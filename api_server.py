import asyncio
import logging
import re
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import pandas as pd
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware

logger = logging.getLogger("ChainGuardAPI")

live_backend = None
backend_import_error: str | None = None
try:
    import live_backend as _lb  # type: ignore

    live_backend = _lb
except Exception as exc:
    backend_import_error = str(exc)
    logger.warning("live_backend unavailable at startup: %s", exc)

app = FastAPI(title="ChainGuard API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

BASE_DIR = Path(__file__).resolve().parent
DATA_DIR = BASE_DIR / "data"
MODELS_DIR = BASE_DIR / "models"

GNN_SCORE_FILE = DATA_DIR / "alchemy_gnn_wallet_scores.csv"
CNN_SCORE_FILE = DATA_DIR / "alchemy_cnn_wallet_predictions.csv"
GRAPH_NODES_FILE = DATA_DIR / "alchemy_graph_nodes.csv"
GRAPH_EDGES_FILE = DATA_DIR / "alchemy_graph_edges.csv"
GRAPHSAGE_MODEL_FILE = MODELS_DIR / "graphsage_autoencoder.pt"
GRAPHSAGE_SCALER_FILE = MODELS_DIR / "graphsage_scaler.pkl"

ADDRESS_RE = re.compile(r"^0x[a-fA-F0-9]{40}$")
TX_HASH_RE = re.compile(r"^0x[a-fA-F0-9]{64}$")

_live_task: asyncio.Task | None = None
_live_state: str = "idle"
_live_error: str | None = None

# In-memory caches invalidated by file mtime
_gnn_cache: dict[str, Any] = {"mtime": None, "records": {}}
_cnn_cache: dict[str, Any] = {"mtime": None, "scores": {}}
_edges_cache: dict[str, Any] = {"mtime": None, "adj": {}}


def _score_from_record(rec: dict[str, Any]) -> int:
    pct = rec.get("gnn_anomaly_percentile")
    if pct is not None and pd.notna(pct):
        return max(0, min(100, round(float(pct) * 100)))
    raw = rec.get("gnn_anomaly_score")
    if raw is not None and pd.notna(raw):
        return max(0, min(100, round(float(raw) * 100)))
    return 0


def _level_for(score: int) -> str:
    if score >= 75:
        return "High"
    if score >= 55:
        return "Elevated"
    if score >= 35:
        return "Medium"
    return "Low"


def _load_historical_gnn() -> dict[str, dict[str, Any]]:
    if not GNN_SCORE_FILE.exists():
        return {}
    mtime = GNN_SCORE_FILE.stat().st_mtime
    if _gnn_cache["mtime"] == mtime:
        return _gnn_cache["records"]

    records: dict[str, dict[str, Any]] = {}
    try:
        df = pd.read_csv(GNN_SCORE_FILE)
        for row in df.to_dict(orient="records"):
            addr = str(row.get("wallet_address", "")).strip().lower()
            if addr:
                records[addr] = row
        _gnn_cache["mtime"] = mtime
        _gnn_cache["records"] = records
    except Exception:
        logger.exception("Failed to read %s", GNN_SCORE_FILE)
    return records


def _load_cnn_scores() -> dict[str, float]:
    if not CNN_SCORE_FILE.exists():
        return {}
    mtime = CNN_SCORE_FILE.stat().st_mtime
    if _cnn_cache["mtime"] == mtime:
        return _cnn_cache["scores"]

    scores: dict[str, float] = {}
    try:
        df = pd.read_csv(CNN_SCORE_FILE, usecols=["wallet_address", "cnn_fraud_score"])
        for addr, score in zip(df["wallet_address"], df["cnn_fraud_score"]):
            a = str(addr).strip().lower()
            if a and pd.notna(score):
                scores[a] = float(score)
        _cnn_cache["mtime"] = mtime
        _cnn_cache["scores"] = scores
    except Exception:
        logger.exception("Failed to read %s", CNN_SCORE_FILE)
    return scores


def _load_graph_adjacency() -> dict[str, list[dict[str, Any]]]:
    if not GRAPH_EDGES_FILE.exists():
        return {}
    mtime = GRAPH_EDGES_FILE.stat().st_mtime
    if _edges_cache["mtime"] == mtime:
        return _edges_cache["adj"]

    adj: dict[str, list[dict[str, Any]]] = {}
    try:
        usecols = [
            "from_address",
            "to_address",
            "external_unique_tx_count",
            "internal_unique_tx_count",
            "erc20_unique_tx_count",
            "external_eth_value",
            "internal_eth_value",
        ]
        df = pd.read_csv(GRAPH_EDGES_FILE, usecols=usecols)
        for row in df.itertuples(index=False):
            src = str(row.from_address).strip().lower()
            dst = str(row.to_address).strip().lower()
            if not src or not dst:
                continue
            tx_count = int(
                (row.external_unique_tx_count or 0)
                + (row.internal_unique_tx_count or 0)
                + (row.erc20_unique_tx_count or 0)
            )
            eth_val = float((row.external_eth_value or 0.0) + (row.internal_eth_value or 0.0))
            adj.setdefault(src, []).append(
                {"peer": dst, "direction": "out", "txCount": max(1, tx_count), "ethValue": eth_val}
            )
            adj.setdefault(dst, []).append(
                {"peer": src, "direction": "in", "txCount": max(1, tx_count), "ethValue": eth_val}
            )
        _edges_cache["mtime"] = mtime
        _edges_cache["adj"] = adj
    except Exception:
        logger.exception("Failed to read %s", GRAPH_EDGES_FILE)
    return adj


def _merged_wallet_map() -> dict[str, dict[str, Any]]:
    records = dict(_load_historical_gnn())
    if live_backend is not None:
        for addr, live_rec in live_backend.wallet_scores.items():
            key = addr.lower()
            base = dict(records.get(key, {}))
            base.update(live_rec)
            base["_is_live"] = True
            records[key] = base
    return records


def _format_wallet(
    addr: str,
    rec: dict[str, Any] | None,
    cnn_scores: dict[str, float] | None = None,
) -> dict[str, Any]:
    rec = rec or {}
    score = _score_from_record(rec)
    level = _level_for(score)
    label = rec.get("gnn_anomaly_label") or rec.get("gnn_flag") or level
    raw_score = rec.get("gnn_anomaly_score")
    pct = rec.get("gnn_anomaly_percentile")

    cnn_raw = (cnn_scores or {}).get(addr)
    behavioral = max(0, min(100, round(cnn_raw * 100))) if cnn_raw is not None else 0

    reasons: list[str] = []
    if rec:
        reasons.append(f"{label} (unsupervised pattern score)")
    if pct is not None and pd.notna(pct):
        reasons.append(f"GraphSAGE anomaly percentile: {float(pct) * 100:.1f}%")
    elif raw_score is not None and pd.notna(raw_score):
        reasons.append(f"GraphSAGE reconstruction error: {float(raw_score):.4f}")
    if cnn_raw is not None:
        reasons.append(f"CNN provisional score: {cnn_raw * 100:.1f}%")
    if not reasons:
        reasons.append("No historical or live model score recorded yet")

    out_tx = int(rec.get("outgoing_external_transactions", 0) or 0) + int(
        rec.get("outgoing_erc20_transactions", 0) or 0
    )
    in_tx = int(rec.get("incoming_external_transactions", 0) or 0) + int(
        rec.get("incoming_erc20_transactions", 0) or 0
    )
    out_deg = int(rec.get("outgoing_degree", 0) or 0)
    in_deg = int(rec.get("incoming_degree", 0) or 0)
    sent_eth = round(float(rec.get("outgoing_eth", 0.0) or 0.0), 6)
    recv_eth = round(float(rec.get("incoming_eth", 0.0) or 0.0), 6)

    return {
        "address": addr,
        "score": score,
        "level": level,
        "reasons": reasons,
        "txCount": out_tx + in_tx,
        "sent": sent_eth,
        "received": recv_eth,
        "counterparties": out_deg + in_deg,
        "failed": 0,
        "contracts": int(rec.get("outgoing_erc20_events", 0) or 0),
        "behavioral": behavioral,
        "anomaly": score,
        "graph": score,
    }


def _format_tx(tx: dict[str, Any], wallet_score_map: dict[str, int]) -> dict[str, Any]:
    sender = (tx.get("from_address") or "").lower()
    receiver = (tx.get("to_address") or "").lower()
    risk = max(wallet_score_map.get(sender, 0), wallet_score_map.get(receiver, 0))
    gas_used = int(tx.get("gas_used", 0) or 0)
    fee_eth = float(tx.get("transaction_fee_eth", 0.0) or 0.0)
    gas_price_gwei = (
        round((fee_eth * 1e9) / gas_used, 2) if gas_used > 0 and fee_eth > 0 else float(tx.get("gas_price_gwei", 0) or 0)
    )
    value_eth = round(float(tx.get("value_eth", 0.0) or 0.0), 6)
    status_ok = tx.get("status", 1) == 1

    indicators: list[str] = []
    if not status_ok:
        indicators.append("Transaction reverted / failed")
    if tx.get("contract_created") or not receiver:
        indicators.append("Contract creation")
    if value_eth >= 10.0:
        indicators.append(f"High ETH transfer ({value_eth:.2f} ETH)")
    if wallet_score_map.get(sender, 0) >= 75:
        indicators.append("Sender flagged in high anomaly percentile (GraphSAGE)")
    if receiver and wallet_score_map.get(receiver, 0) >= 75:
        indicators.append("Receiver flagged in high anomaly percentile (GraphSAGE)")
    token_transfers = tx.get("token_transfers") or []
    if len(token_transfers) > 0:
        indicators.append(f"{len(token_transfers)} ERC-20 transfer(s)")

    return {
        "hash": tx.get("tx_hash", ""),
        "from": sender,
        "to": receiver or "Contract Creation",
        "value": value_eth,
        "gas": gas_used,
        "gasPrice": gas_price_gwei,
        "status": "Success" if status_ok else "Failed",
        "risk": risk,
        "timestamp": tx.get("datetime_utc", ""),
        "block": int(tx.get("block_number", 0) or 0),
        "indicators": indicators,
    }


def _assets_status() -> dict[str, bool]:
    return {
        "graphNodes": GRAPH_NODES_FILE.exists(),
        "graphEdges": GRAPH_EDGES_FILE.exists(),
        "graphsageModel": GRAPHSAGE_MODEL_FILE.exists(),
        "graphsageScaler": GRAPHSAGE_SCALER_FILE.exists(),
        "gnnScores": GNN_SCORE_FILE.exists(),
    }


@app.get("/api/health")
def health():
    assets = _assets_status()
    return {
        "status": "ok",
        "liveBackendReady": live_backend is not None,
        "liveBackendError": backend_import_error,
        "graphsageLoaded": live_backend is not None and live_backend.gnn_model is not None,
        "assetsReady": all(
            [assets["graphNodes"], assets["graphEdges"], assets["graphsageModel"], assets["graphsageScaler"]]
        ),
        "assets": assets,
    }


def _compute_live_wallet_stats(txs: list[dict[str, Any]]) -> dict[str, dict[str, Any]]:
    stats: dict[str, dict[str, Any]] = {}

    def _entry(a: str) -> dict[str, Any]:
        cur = stats.get(a)
        if cur is None:
            cur = {
                "txCount": 0,
                "sent": 0.0,
                "received": 0.0,
                "peers": set(),
                "failed": 0,
                "contracts": 0,
            }
            stats[a] = cur
        return cur

    for tx in txs:
        sender = (tx.get("from_address") or "").lower()
        receiver = (tx.get("to_address") or "").lower()
        val = float(tx.get("value_eth", 0.0) or 0.0)
        failed = 1 if tx.get("status", 1) != 1 else 0
        token_transfers = tx.get("token_transfers") or []
        is_contract = bool(tx.get("contract_created")) or len(token_transfers) > 0

        if sender:
            s = _entry(sender)
            s["txCount"] += 1
            s["sent"] += val
            s["failed"] += failed
            if is_contract:
                s["contracts"] += 1
            if receiver and receiver != sender:
                s["peers"].add(receiver)

        if receiver:
            r = _entry(receiver)
            r["txCount"] += 1
            r["received"] += val
            r["failed"] += failed
            if sender and sender != receiver:
                r["peers"].add(sender)

        for w in tx.get("affected_wallets") or []:
            wl = str(w).lower()
            if wl and wl not in (sender, receiver):
                _entry(wl)

        for tr in token_transfers:
            tsrc = (tr.get("from_address") or "").lower()
            tdst = (tr.get("to_address") or "").lower()
            if tsrc:
                e = _entry(tsrc)
                e["contracts"] += 1
                if tdst and tdst != tsrc:
                    e["peers"].add(tdst)
            if tdst:
                e = _entry(tdst)
                e["contracts"] += 1
                if tsrc and tsrc != tdst:
                    e["peers"].add(tsrc)

    return stats


def _live_record_for(addr: str, hist_map: dict[str, dict[str, Any]]) -> dict[str, Any] | None:
    if live_backend is not None and addr in live_backend.wallet_scores:
        return live_backend.wallet_scores[addr]
    return hist_map.get(addr)


@app.get("/api/overview")
def get_overview():
    txs = list(live_backend.live_transactions) if live_backend is not None else []
    live_stats = _compute_live_wallet_stats(txs)
    hist_map = _load_historical_gnn() if live_stats else {}

    counts = {"Low": 0, "Medium": 0, "Elevated": 0, "High": 0}
    high_risk_count = 0
    wallet_score_map: dict[str, int] = {}

    for addr in live_stats:
        rec = _live_record_for(addr, hist_map)
        score = _score_from_record(rec) if rec else 0
        wallet_score_map[addr] = score
        level = _level_for(score)
        counts[level] += 1
        if score >= 75:
            high_risk_count += 1

    risk_distribution = [
        {"level": "Low", "count": counts["Low"], "fill": "var(--risk-low)"},
        {"level": "Medium", "count": counts["Medium"], "fill": "var(--risk-medium)"},
        {"level": "Elevated", "count": counts["Elevated"], "fill": "var(--risk-elevated)"},
        {"level": "High", "count": counts["High"], "fill": "var(--risk-high)"},
    ]
    has_wallets = len(live_stats) > 0

    recent_high_risk = [
        _format_tx(tx, wallet_score_map)
        for tx in reversed(txs)
    ]
    recent_high_risk = [t for t in recent_high_risk if t["risk"] >= 55]
    recent_high_risk.sort(key=lambda t: (t["risk"], t["block"]), reverse=True)

    return {
        "transactions": len(txs),
        "wallets": len(live_stats),
        "highRiskAddresses": high_risk_count,
        "riskDistribution": risk_distribution if has_wallets else [],
        "recentHighRisk": recent_high_risk[:10],
    }


@app.get("/api/live/status")
def live_status():
    global _live_state, _live_error
    if _live_task is not None and _live_task.done() and _live_state == "running":
        exc = _live_task.exception() if not _live_task.cancelled() else None
        _live_state = "stopped"
        if exc is not None:
            _live_error = str(exc)

    wallet_map = _merged_wallet_map()
    wallet_score_map = {addr: _score_from_record(rec) for addr, rec in wallet_map.items()}
    raw_txs = list(live_backend.live_transactions) if live_backend is not None else []
    txs = [_format_tx(tx, wallet_score_map) for tx in reversed(raw_txs[-200:])]
    target = live_backend.MAX_TRANSACTIONS if live_backend is not None else 500

    return {
        "state": _live_state,
        "count": len(raw_txs),
        "target": target,
        "error": _live_error,
        "transactions": txs,
    }


@app.post("/api/live/start")
async def live_start():
    global _live_task, _live_state, _live_error

    if live_backend is None:
        raise HTTPException(
            status_code=400,
            detail=backend_import_error or "live_backend is not available",
        )

    if _live_task is not None and not _live_task.done():
        _live_state = "running"
        return {"state": _live_state}

    try:
        if not await asyncio.to_thread(live_backend.w3.is_connected):
            raise ConnectionError("Could not connect to Ethereum through Alchemy HTTP.")
        if live_backend.gnn_model is None:
            await asyncio.to_thread(live_backend.load_live_graphsage)
    except Exception as exc:
        _live_error = str(exc)
        raise HTTPException(status_code=400, detail=str(exc))

    _live_error = None
    _live_state = "running"
    if hasattr(live_backend, "stop_requested"):
        live_backend.stop_requested.clear()
    _live_task = asyncio.create_task(live_backend.listen())
    return {"state": _live_state}


@app.post("/api/live/stop")
async def live_stop():
    global _live_task, _live_state

    if live_backend is not None and hasattr(live_backend, "stop_requested"):
        live_backend.stop_requested.set()
    if _live_task is not None and not _live_task.done():
        _live_task.cancel()
        try:
            await _live_task
        except asyncio.CancelledError:
            pass
    _live_task = None
    _live_state = "stopped"
    return {"state": _live_state}


@app.on_event("shutdown")
async def _shutdown_live_monitoring():
    await live_stop()


@app.get("/api/results")
def get_results(limit: int = Query(200, ge=10, le=1000), q: str = Query("")):
    txs = list(live_backend.live_transactions) if live_backend is not None else []
    live_stats = _compute_live_wallet_stats(txs)
    if not live_stats:
        return {"wallets": [], "total": 0}

    hist_map = _load_historical_gnn()
    cnn_scores = _load_cnn_scores()
    query = q.strip().lower()

    results: list[dict[str, Any]] = []
    for addr, st in live_stats.items():
        if query and query not in addr:
            continue
        w = _format_wallet(addr, _live_record_for(addr, hist_map), cnn_scores)
        w["txCount"] = st["txCount"]
        w["sent"] = round(st["sent"], 6)
        w["received"] = round(st["received"], 6)
        w["counterparties"] = len(st["peers"])
        w["failed"] = st["failed"]
        w["contracts"] = st["contracts"]
        results.append(w)

    results.sort(key=lambda w: (w["score"], w["txCount"]), reverse=True)
    return {"wallets": results[:limit], "total": len(live_stats)}


def _fetch_tx_from_alchemy(tx_hash: str) -> dict[str, Any] | None:
    if live_backend is None:
        return None
    w3 = live_backend.w3
    try:
        tx = w3.eth.get_transaction(tx_hash)
    except Exception:
        return None
    if tx is None:
        return None

    receipt = None
    try:
        receipt = w3.eth.get_transaction_receipt(tx_hash)
    except Exception:
        receipt = None

    block_num = int(tx.get("blockNumber") or 0)
    dt_utc = ""
    if block_num > 0:
        try:
            blk = w3.eth.get_block(block_num)
            dt_utc = datetime.fromtimestamp(int(blk.timestamp), timezone.utc).isoformat()
        except Exception:
            dt_utc = ""

    gas_used = int(receipt["gasUsed"]) if receipt is not None else int(tx.get("gas", 0))
    eff_gas_price = (
        int(receipt.get("effectiveGasPrice", tx.get("gasPrice", 0)))
        if receipt is not None
        else int(tx.get("gasPrice", 0))
    )
    fee_eth = float(w3.from_wei(gas_used * eff_gas_price, "ether"))
    value_eth = float(w3.from_wei(int(tx.get("value", 0)), "ether"))
    status = int(receipt["status"]) if receipt is not None and "status" in receipt else 1

    return {
        "tx_hash": tx_hash.lower(),
        "block_number": block_num,
        "datetime_utc": dt_utc,
        "from_address": (tx.get("from") or "").lower(),
        "to_address": (tx.get("to") or "").lower() if tx.get("to") else "",
        "value_eth": value_eth,
        "gas_used": gas_used,
        "transaction_fee_eth": fee_eth,
        "gas_price_gwei": round(eff_gas_price / 1e9, 2),
        "status": status,
        "contract_created": receipt is not None and receipt.get("contractAddress") is not None,
        "token_transfers": [],
    }


@app.get("/api/tx/{tx_hash}")
async def get_tx_detail(tx_hash: str):
    tx_hash_clean = tx_hash.strip().lower()
    if not TX_HASH_RE.match(tx_hash_clean):
        raise HTTPException(status_code=400, detail="Invalid Ethereum transaction hash format.")

    wallet_map = _merged_wallet_map()
    wallet_score_map = {addr: _score_from_record(rec) for addr, rec in wallet_map.items()}

    if live_backend is not None:
        for tx in reversed(live_backend.live_transactions):
            if (tx.get("tx_hash") or "").lower() == tx_hash_clean:
                return {"transaction": _format_tx(tx, wallet_score_map)}

    fetched = await asyncio.to_thread(_fetch_tx_from_alchemy, tx_hash_clean)
    if fetched is None:
        raise HTTPException(status_code=404, detail="Transaction not found on Ethereum Mainnet.")

    return {"transaction": _format_tx(fetched, wallet_score_map)}


def _fetch_wallet_transfers_from_alchemy(address: str, max_count: int = 15) -> list[dict[str, Any]]:
    if live_backend is None:
        return []
    w3 = live_backend.w3
    transfers: list[dict[str, Any]] = []
    for direction_key in ("fromAddress", "toAddress"):
        try:
            resp = w3.provider.make_request(
                "alchemy_getAssetTransfers",
                [
                    {
                        direction_key: address,
                        "category": ["external", "erc20"],
                        "withMetadata": True,
                        "order": "desc",
                        "maxCount": hex(max_count),
                    }
                ],
            )
            for item in (resp.get("result") or {}).get("transfers", []):
                meta = item.get("metadata") or {}
                transfers.append(
                    {
                        "tx_hash": (item.get("hash") or "").lower(),
                        "block_number": int(item["blockNum"], 16) if item.get("blockNum") else 0,
                        "datetime_utc": meta.get("blockTimestamp") or "",
                        "from_address": (item.get("from") or "").lower(),
                        "to_address": (item.get("to") or "").lower(),
                        "value_eth": float(item.get("value") or 0.0) if item.get("category") == "external" else 0.0,
                        "gas_used": 0,
                        "transaction_fee_eth": 0.0,
                        "status": 1,
                        "token_transfers": [item] if item.get("category") == "erc20" else [],
                    }
                )
        except Exception as exc:
            logger.warning("alchemy_getAssetTransfers (%s) failed for %s: %s", direction_key, address, exc)
    # Deduplicate by tx_hash preserving order
    seen: set[str] = set()
    unique: list[dict[str, Any]] = []
    for t in sorted(transfers, key=lambda x: x["block_number"], reverse=True):
        h = t["tx_hash"]
        if h and h not in seen:
            seen.add(h)
            unique.append(t)
    return unique[:max_count]


@app.get("/api/wallet/{address}")
async def get_wallet_detail(address: str):
    addr = address.strip().lower()
    if not ADDRESS_RE.match(addr):
        raise HTTPException(status_code=400, detail="Invalid Ethereum wallet address format.")

    raw_live = list(live_backend.live_transactions) if live_backend is not None else []
    live_stats = _compute_live_wallet_stats(raw_live)
    wallet_map = _merged_wallet_map()
    cnn_scores = _load_cnn_scores()
    wallet_score_map = {a: _score_from_record(rec) for a, rec in wallet_map.items()}

    rec = wallet_map.get(addr)
    formatted_wallet = _format_wallet(addr, rec, cnn_scores)

    txs: list[dict[str, Any]] = []
    for tx in reversed(raw_live):
        if (tx.get("from_address") or "").lower() == addr or (tx.get("to_address") or "").lower() == addr:
            txs.append(_format_tx(tx, wallet_score_map))

    if addr in live_stats:
        st = live_stats[addr]
        formatted_wallet["txCount"] = st["txCount"]
        formatted_wallet["sent"] = round(st["sent"], 6)
        formatted_wallet["received"] = round(st["received"], 6)
        formatted_wallet["counterparties"] = len(st["peers"])
        formatted_wallet["failed"] = st["failed"]
        formatted_wallet["contracts"] = st["contracts"]
    else:
        if len(txs) < 10:
            alchemy_txs = await asyncio.to_thread(_fetch_wallet_transfers_from_alchemy, addr, 15)
            seen_hashes = {t["hash"] for t in txs}
            for atx in alchemy_txs:
                if atx["tx_hash"] not in seen_hashes:
                    txs.append(_format_tx(atx, wallet_score_map))
                    seen_hashes.add(atx["tx_hash"])

        if formatted_wallet["txCount"] == 0 and len(txs) > 0:
            formatted_wallet["txCount"] = len(txs)
            formatted_wallet["sent"] = round(sum(t["value"] for t in txs if t["from"] == addr), 6)
            formatted_wallet["received"] = round(sum(t["value"] for t in txs if t["to"] == addr), 6)
            peers = {t["to"] if t["from"] == addr else t["from"] for t in txs} - {addr, "", "Contract Creation"}
            formatted_wallet["counterparties"] = len(peers)

    return {"wallet": formatted_wallet, "transactions": txs}


@app.get("/api/graph/{address}")
async def get_wallet_graph(address: str, limit: int = Query(16, ge=1, le=50)):
    addr = address.strip().lower()
    if not ADDRESS_RE.match(addr):
        raise HTTPException(status_code=400, detail="Invalid Ethereum wallet address format.")

    raw_live = list(live_backend.live_transactions) if live_backend is not None else []
    live_stats = _compute_live_wallet_stats(raw_live)
    wallet_map = _merged_wallet_map()
    cnn_scores = _load_cnn_scores()

    center = _format_wallet(addr, wallet_map.get(addr), cnn_scores)
    if addr in live_stats:
        center["txCount"] = live_stats[addr]["txCount"]

    peer_stats: dict[str, dict[str, Any]] = {}
    for tx in raw_live:
        src = (tx.get("from_address") or "").lower()
        dst = (tx.get("to_address") or "").lower()
        if src == addr and dst and dst != addr:
            cur = peer_stats.setdefault(dst, {"txCount": 0, "ethValue": 0.0})
            cur["txCount"] += 1
            cur["ethValue"] += float(tx.get("value_eth", 0.0) or 0.0)
        elif dst == addr and src and src != addr:
            cur = peer_stats.setdefault(src, {"txCount": 0, "ethValue": 0.0})
            cur["txCount"] += 1
            cur["ethValue"] += float(tx.get("value_eth", 0.0) or 0.0)

    if not peer_stats:
        adj = _load_graph_adjacency()
        for edge in adj.get(addr, []):
            peer = edge["peer"]
            if peer == addr:
                continue
            cur = peer_stats.setdefault(peer, {"txCount": 0, "ethValue": 0.0})
            cur["txCount"] += edge["txCount"]
            cur["ethValue"] += edge["ethValue"]

    if not peer_stats:
        alchemy_txs = await asyncio.to_thread(_fetch_wallet_transfers_from_alchemy, addr, 15)
        for tx in alchemy_txs:
            src = tx["from_address"]
            dst = tx["to_address"]
            peer = dst if src == addr else src
            if peer and peer != addr:
                cur = peer_stats.setdefault(peer, {"txCount": 0, "ethValue": 0.0})
                cur["txCount"] += 1
                cur["ethValue"] += float(tx.get("value_eth", 0.0) or 0.0)

    sorted_peers = sorted(peer_stats.items(), key=lambda item: (item[1]["txCount"], item[1]["ethValue"]), reverse=True)[
        :limit
    ]

    nodes = []
    for peer_addr, stats in sorted_peers:
        w = _format_wallet(peer_addr, wallet_map.get(peer_addr), cnn_scores)
        nodes.append(
            {
                "wallet": w,
                "frequency": stats["txCount"],
                "ethValue": round(stats["ethValue"], 6),
            }
        )

    return {"center": center, "nodes": nodes}
