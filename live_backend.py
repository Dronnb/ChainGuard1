
import asyncio
import json
import os
import logging
import threading

from collections import defaultdict, deque
from datetime import datetime, timezone
from pathlib import Path

import numpy as np
import pandas as pd
import torch
import torch.nn as nn
import scipy.sparse as sp
import joblib
import websockets

from dotenv import load_dotenv
from web3 import Web3



# ============================================================
# 1. CONFIGURATION
# ============================================================

BASE_DIR = Path(__file__).resolve().parent

load_dotenv(BASE_DIR / ".env")

API_KEY = os.getenv("ALCHEMY_API_KEY")

if not API_KEY:
    raise RuntimeError("ALCHEMY_API_KEY not found in .env")

HTTP_URL = f"https://eth-mainnet.g.alchemy.com/v2/{API_KEY}"
WS_URL = f"wss://eth-mainnet.g.alchemy.com/v2/{API_KEY}"

w3 = Web3(
    Web3.HTTPProvider(
        HTTP_URL,
        request_kwargs={"timeout": 30}
    )
)

MAX_TRANSACTIONS = 500
# GraphSAGE is evaluated on the updated graph for wallets touched in each block.

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)s | %(message)s"
)

logger = logging.getLogger("ChainGuard")


# ============================================================
# 2A. LIVE GRAPHSAGE MODEL + HISTORICAL GRAPH CONTEXT
# ============================================================

DATA_DIR = BASE_DIR / "data"
MODELS_DIR = BASE_DIR / "models"
GRAPH_NODES_FILE = DATA_DIR / "alchemy_graph_nodes.csv"
GRAPH_EDGES_FILE = DATA_DIR / "alchemy_graph_edges.csv"
GNN_SCORE_FILE = DATA_DIR / "alchemy_gnn_wallet_scores.csv"
GRAPHSAGE_MODEL_FILE = MODELS_DIR / "graphsage_autoencoder.pt"
GRAPHSAGE_SCALER_FILE = MODELS_DIR / "graphsage_scaler.pkl"

GNN_FEATURES = [
    "outgoing_degree",
    "outgoing_external_events",
    "outgoing_external_transactions",
    "outgoing_internal_events",
    "outgoing_internal_transactions",
    "outgoing_erc20_events",
    "outgoing_erc20_transactions",
    "outgoing_eth",
    "incoming_degree",
    "incoming_external_events",
    "incoming_external_transactions",
    "incoming_internal_events",
    "incoming_internal_transactions",
    "incoming_erc20_events",
    "incoming_erc20_transactions",
    "incoming_eth",
]

GNN_HIDDEN_DIM = 32
GNN_EMBED_DIM = 16
GNN_DEVICE = torch.device("cpu")


class GraphSAGEAutoencoder(nn.Module):
    """Must remain architecture-compatible with train_graphsage.py."""

    def __init__(self, input_dim):
        super().__init__()
        self.layer1 = nn.Linear(input_dim * 2, GNN_HIDDEN_DIM)
        self.layer2 = nn.Linear(GNN_HIDDEN_DIM * 2, GNN_EMBED_DIM)
        self.decoder = nn.Linear(GNN_EMBED_DIM, input_dim)
        self.relu = nn.ReLU()
        self.dropout = nn.Dropout(0.1)

    def forward(self, x, adjacency):
        neighbor1 = torch.sparse.mm(adjacency, x)
        h1 = self.relu(self.layer1(torch.cat([x, neighbor1], dim=1)))
        h1 = self.dropout(h1)
        neighbor2 = torch.sparse.mm(adjacency, h1)
        h2 = self.relu(self.layer2(torch.cat([h1, neighbor2], dim=1)))
        return h2, self.decoder(h2)


gnn_model = None
gnn_scaler = None
gnn_scaler_mean = None
gnn_scaler_scale = None
gnn_base_features = None
stop_requested = threading.Event()
MAX_NEIGHBORS = 64
gnn_base_adjacency = None
gnn_base_out_adjacency = None
gnn_base_in_adjacency = None
gnn_wallet_to_id = {}
gnn_base_node_count = 0
gnn_next_node_id = 0
gnn_live_deltas = {}
gnn_live_neighbors = defaultdict(set)
gnn_live_out_pairs = set()
gnn_live_in_pairs = set()
gnn_seen_external_hashes = set()
gnn_seen_erc20_hashes = set()
gnn_seen_erc20_wallet_txs = set()
gnn_reference_scores = np.array([], dtype=np.float64)


def _load_sorted_scores(path, column):
    if not path.exists():
        return np.array([], dtype=np.float64)
    frame = pd.read_csv(path, usecols=[column])
    values = pd.to_numeric(frame[column], errors="coerce").dropna().to_numpy(dtype=np.float64)
    return np.sort(values)


def load_live_graphsage():
    """Load trained GraphSAGE and its historical graph as the live graph baseline."""
    global gnn_model, gnn_scaler, gnn_scaler_mean, gnn_scaler_scale, gnn_base_features
    global gnn_base_adjacency, gnn_base_out_adjacency, gnn_base_in_adjacency
    global gnn_wallet_to_id, gnn_base_node_count, gnn_next_node_id
    global gnn_reference_scores

    required = [GRAPH_NODES_FILE, GRAPH_EDGES_FILE,
                GRAPHSAGE_MODEL_FILE, GRAPHSAGE_SCALER_FILE]
    missing = [str(x) for x in required if not x.exists()]
    if missing:
        raise FileNotFoundError(
            "Live GraphSAGE requires these trained graph assets: " + ", ".join(missing)
        )

    logger.info("Loading historical graph as the starting live graph...")
    nodes = pd.read_csv(GRAPH_NODES_FILE, usecols=["wallet_address"] + GNN_FEATURES)
    edges = pd.read_csv(GRAPH_EDGES_FILE, usecols=["from_address", "to_address"])
    nodes["wallet_address"] = nodes["wallet_address"].astype(str).str.lower().str.strip()
    nodes = nodes.drop_duplicates("wallet_address", keep="last").reset_index(drop=True)
    gnn_wallet_to_id = {address: i for i, address in enumerate(nodes["wallet_address"])}
    gnn_base_node_count = len(nodes)
    gnn_next_node_id = gnn_base_node_count

    raw = nodes[GNN_FEATURES].apply(pd.to_numeric, errors="coerce")
    raw = raw.replace([np.inf, -np.inf], np.nan).fillna(0).clip(lower=0)
    gnn_base_features = np.log1p(raw.to_numpy(dtype=np.float32))

    edges["from_address"] = edges["from_address"].astype(str).str.lower().str.strip()
    edges["to_address"] = edges["to_address"].astype(str).str.lower().str.strip()
    src = edges["from_address"].map(gnn_wallet_to_id)
    dst = edges["to_address"].map(gnn_wallet_to_id)
    valid = src.notna() & dst.notna()
    src = src[valid].astype(np.int64).to_numpy()
    dst = dst[valid].astype(np.int64).to_numpy()
    n = gnn_base_node_count
    directed = sp.coo_matrix((np.ones(len(src), dtype=np.float32), (src, dst)), shape=(n, n)).tocsr()
    gnn_base_out_adjacency = directed
    gnn_base_in_adjacency = directed.T.tocsr()
    adjacency = directed.maximum(directed.T).tocsr()
    adjacency.sort_indices()
    gnn_base_adjacency = adjacency

    gnn_scaler = joblib.load(GRAPHSAGE_SCALER_FILE)
    gnn_scaler_mean = np.asarray(gnn_scaler.mean_, dtype=np.float32)
    gnn_scaler_scale = np.where(np.asarray(gnn_scaler.scale_, dtype=np.float32) == 0, 1.0, np.asarray(gnn_scaler.scale_, dtype=np.float32))
    checkpoint = torch.load(GRAPHSAGE_MODEL_FILE, map_location=GNN_DEVICE, weights_only=False)
    gnn_model = GraphSAGEAutoencoder(input_dim=len(GNN_FEATURES)).to(GNN_DEVICE)
    gnn_model.load_state_dict(checkpoint["model_state_dict"])
    gnn_model.eval()

    try:
        gnn_reference_scores = _load_sorted_scores(GNN_SCORE_FILE, "gnn_anomaly_score")
    except Exception:
        logger.exception("Could not load historical GNN score distribution.")
    logger.info("Live GraphSAGE ready | baseline wallets=%s | baseline edges=%s",
                n, len(src))
    logger.info("Loaded historical GNN score reference | scores=%s",
                len(gnn_reference_scores))


def ensure_graph_wallet(address):
    address = address.lower()
    idx = gnn_wallet_to_id.get(address)
    if idx is None:
        global gnn_next_node_id
        idx = gnn_next_node_id
        gnn_next_node_id += 1
        gnn_wallet_to_id[address] = idx
        gnn_live_deltas[idx] = np.zeros(len(GNN_FEATURES), dtype=np.float32)
    return idx


def add_graph_delta(idx, feature, amount=1.0):
    delta = gnn_live_deltas.get(idx)
    if delta is None:
        delta = np.zeros(len(GNN_FEATURES), dtype=np.float32)
        gnn_live_deltas[idx] = delta
    delta[GNN_FEATURES.index(feature)] += float(amount)


def graph_feature_vector(idx):
    if idx < gnn_base_node_count:
        values = gnn_base_features[idx].copy()
    else:
        values = np.zeros(len(GNN_FEATURES), dtype=np.float32)
    delta = gnn_live_deltas.get(idx)
    if delta is not None:
        # Base features were log1p transformed. Apply the same transform after
        # adding raw live increments to the original raw baseline values.
        if idx < gnn_base_node_count:
            # Recover raw baseline, add raw live increments, then log1p.
            raw_base = np.expm1(gnn_base_features[idx])
            values = np.log1p(np.maximum(raw_base + delta, 0)).astype(np.float32)
        else:
            values = np.log1p(np.maximum(delta, 0)).astype(np.float32)
    values = np.asarray(values, dtype=np.float32).reshape(-1)
    if values.size != len(GNN_FEATURES):
        raise ValueError(
            f"Wallet node {idx} has {values.size} features; "
            f"GraphSAGE requires {len(GNN_FEATURES)}"
        )
    if gnn_scaler_mean is not None and gnn_scaler_scale is not None:
        scaled = ((values - gnn_scaler_mean) / gnn_scaler_scale).astype(np.float32)
    else:
        values_df = pd.DataFrame([values], columns=GNN_FEATURES)
        scaled = gnn_scaler.transform(values_df).astype(np.float32).reshape(-1)
    if scaled.size != len(GNN_FEATURES):
        raise ValueError(
            f"Scaled wallet node {idx} has {scaled.size} features; "
            f"expected {len(GNN_FEATURES)}"
        )
    return scaled


def graph_neighbors(idx):
    neighbors = set(gnn_live_neighbors.get(idx, ()))
    if idx < gnn_base_node_count:
        start = gnn_base_adjacency.indptr[idx]
        end = gnn_base_adjacency.indptr[idx + 1]
        neighbors.update(gnn_base_adjacency.indices[start:end].tolist())
    neighbors.discard(idx)
    return neighbors


def has_base_directed_edge(source_id, target_id, incoming=False):
    if source_id >= gnn_base_node_count or target_id >= gnn_base_node_count:
        return False
    matrix = gnn_base_in_adjacency if incoming else gnn_base_out_adjacency
    start = matrix.indptr[source_id]
    end = matrix.indptr[source_id + 1]
    return target_id in matrix.indices[start:end]


def update_live_graph(tx, token_transfers):
    """Append newly mined native-ETH and ERC-20 transfer relationships to graph."""
    tx_hash = normalize_hash(tx["hash"])
    sender = tx["from"].lower()
    receiver = tx["to"].lower() if tx.get("to") else None
    sender_id = ensure_graph_wallet(sender)
    receiver_id = ensure_graph_wallet(receiver) if receiver else None

    if receiver and receiver_id is not None:
        pair = (sender, receiver)
        if pair not in gnn_live_out_pairs:
            already_connected = has_base_directed_edge(sender_id, receiver_id)
            if not already_connected:
                add_graph_delta(sender_id, "outgoing_degree", 1)
            gnn_live_out_pairs.add(pair)
        reverse = (receiver, sender)
        if reverse not in gnn_live_in_pairs:
            already_connected = has_base_directed_edge(receiver_id, sender_id, incoming=True)
            if not already_connected:
                add_graph_delta(receiver_id, "incoming_degree", 1)
            gnn_live_in_pairs.add(reverse)
        if receiver_id != sender_id:
            if receiver_id not in graph_neighbors(sender_id):
                gnn_live_neighbors[sender_id].add(receiver_id)
                gnn_live_neighbors[receiver_id].add(sender_id)

        if tx_hash not in gnn_seen_external_hashes:
            add_graph_delta(sender_id, "outgoing_external_transactions", 1)
            add_graph_delta(receiver_id, "incoming_external_transactions", 1)
            gnn_seen_external_hashes.add(tx_hash)
        add_graph_delta(sender_id, "outgoing_external_events", 1)
        add_graph_delta(receiver_id, "incoming_external_events", 1)

        value_eth = float(w3.from_wei(to_int(tx.get("value", 0)), "ether"))
        add_graph_delta(sender_id, "outgoing_eth", value_eth)
        add_graph_delta(receiver_id, "incoming_eth", value_eth)

    # ERC-20 transfer events contribute event/transaction counts and graph edges;
    # token amounts are deliberately not added to ETH-denominated features.
    for transfer in token_transfers:
        token_sender = transfer["from_address"].lower()
        token_receiver = transfer["to_address"].lower()
        sid = ensure_graph_wallet(token_sender)
        rid = ensure_graph_wallet(token_receiver)
        pair = (token_sender, token_receiver)
        if pair not in gnn_live_out_pairs:
            if not has_base_directed_edge(sid, rid):
                add_graph_delta(sid, "outgoing_degree", 1)
            gnn_live_out_pairs.add(pair)
        reverse = (token_receiver, token_sender)
        if reverse not in gnn_live_in_pairs:
            if not has_base_directed_edge(rid, sid, incoming=True):
                add_graph_delta(rid, "incoming_degree", 1)
            gnn_live_in_pairs.add(reverse)
        if rid != sid and rid not in graph_neighbors(sid):
            gnn_live_neighbors[sid].add(rid)
            gnn_live_neighbors[rid].add(sid)
        add_graph_delta(sid, "outgoing_erc20_events", 1)
        add_graph_delta(rid, "incoming_erc20_events", 1)
        sender_tx_key = (tx_hash, sid, "out")
        receiver_tx_key = (tx_hash, rid, "in")
        if sender_tx_key not in gnn_seen_erc20_wallet_txs:
            add_graph_delta(sid, "outgoing_erc20_transactions", 1)
            gnn_seen_erc20_wallet_txs.add(sender_tx_key)
        if receiver_tx_key not in gnn_seen_erc20_wallet_txs:
            add_graph_delta(rid, "incoming_erc20_transactions", 1)
            gnn_seen_erc20_wallet_txs.add(receiver_tx_key)
        gnn_seen_erc20_hashes.add(tx_hash)


def live_graphsage_score(wallet):
    """Run two-layer local GraphSAGE inference for one affected wallet."""
    if gnn_model is None:
        return None
    target = gnn_wallet_to_id.get(wallet.lower())
    if target is None:
        return None

    first_hop = sorted(graph_neighbors(target))[:MAX_NEIGHBORS]
    nodes_needed = {target} | set(first_hop)
    feature_cache = {idx: graph_feature_vector(idx) for idx in nodes_needed}
    h1_cache = {}

    with torch.no_grad():
        for idx in nodes_needed:
            nbrs = sorted(graph_neighbors(idx))[:MAX_NEIGHBORS]
            rows = [idx] + nbrs
            # Always fetch through the same validated 16-feature path.
            vectors = [
                feature_cache[j] if j in feature_cache else graph_feature_vector(j)
                for j in rows
            ]
            vectors = [np.asarray(v, dtype=np.float32).reshape(-1) for v in vectors]
            bad = [(node_id, vec.size) for node_id, vec in zip(rows, vectors)
                   if vec.size != len(GNN_FEATURES)]
            if bad:
                raise ValueError(f"Inconsistent GraphSAGE feature sizes: {bad[:10]}")

            x_self = torch.from_numpy(feature_cache[idx]).float().reshape(1, -1)
            x_mean = torch.from_numpy(np.mean(np.stack(vectors, axis=0), axis=0))                .float().reshape(1, -1)
            h1 = gnn_model.relu(
                gnn_model.layer1(torch.cat([x_self, x_mean], dim=1))
            )
            h1_cache[idx] = h1

        target_h1 = h1_cache[target]
        neighbour_h1 = [target_h1] + [h1_cache[j] for j in sorted(first_hop)]
        mean_h1 = torch.stack(neighbour_h1, dim=0).mean(dim=0)
        h2 = gnn_model.relu(
            gnn_model.layer2(torch.cat([target_h1, mean_h1], dim=1))
        )
        reconstructed = gnn_model.decoder(h2)
        target_x = torch.from_numpy(feature_cache[target]).float().reshape(1, -1)
        error = torch.mean((reconstructed - target_x) ** 2).item()
    return float(error)


def empirical_percentile(value, sorted_reference):
    if value is None or not np.isfinite(value) or len(sorted_reference) == 0:
        return None
    return float(np.searchsorted(sorted_reference, value, side="right") / len(sorted_reference))


def classify_gnn_percentile(percentile):
    """Classify relative anomaly rank, not verified fraud probability."""
    if percentile is None or not np.isfinite(percentile):
        return "Unranked"
    if percentile >= 0.99:
        return "Fraud / High Risk"
    if percentile >= 0.80:
        return "Suspicious / Medium Risk"
    return "Not Fraud / Low Risk"


# ============================================================
# 3. IN-MEMORY STORAGE
# ============================================================

live_transactions = deque(maxlen=MAX_TRANSACTIONS)

wallet_scores = {}

# ERC-20 token metadata is cached to avoid repeated RPC calls.
token_metadata_cache = {}
MAX_TOKEN_METADATA_CACHE = 1000

# keccak256("Transfer(address,address,uint256)")
TRANSFER_TOPIC = Web3.to_hex(
    Web3.keccak(text="Transfer(address,address,uint256)")
).lower()

ERC20_ABI = [
    {
        "constant": True,
        "inputs": [],
        "name": "decimals",
        "outputs": [{"name": "", "type": "uint8"}],
        "type": "function",
    },
    {
        "constant": True,
        "inputs": [],
        "name": "symbol",
        "outputs": [{"name": "", "type": "string"}],
        "type": "function",
    },
]

processed_transactions = set()
MAX_PROCESSED_HASHES = 10000


# ============================================================
# 4. HELPER FUNCTIONS
# ============================================================

def to_int(value):
    """Convert an RPC hexadecimal quantity or integer to int."""

    if isinstance(value, str):
        return int(value, 16) if value.startswith("0x") else int(value)

    return int(value)


def normalize_hash(value):

    if isinstance(value, (bytes, bytearray)):
        return Web3.to_hex(value).lower()

    return str(value).lower()


def get_token_metadata(token_address):
    """Read ERC-20 symbol/decimals once per token and cache the result."""

    checksum_address = Web3.to_checksum_address(token_address)
    cache_key = checksum_address.lower()

    if cache_key in token_metadata_cache:
        return token_metadata_cache[cache_key]

    metadata = {
        "symbol": "UNKNOWN",
        "decimals": None,
    }

    contract = w3.eth.contract(
        address=checksum_address,
        abi=ERC20_ABI,
    )

    try:
        decimals = contract.functions.decimals().call()
        if 0 <= int(decimals) <= 255:
            metadata["decimals"] = int(decimals)
    except Exception as error:
        logger.debug(
            "Could not read decimals for token %s: %s",
            checksum_address,
            error,
        )

    try:
        symbol = contract.functions.symbol().call()
        if isinstance(symbol, bytes):
            symbol = symbol.rstrip(b"\\x00").decode(
                "utf-8", errors="replace"
            )
        metadata["symbol"] = str(symbol).strip() or "UNKNOWN"
    except Exception as error:
        logger.debug(
            "Could not read symbol for token %s: %s",
            checksum_address,
            error,
        )

    # Keep the cache bounded during long-running monitoring.
    if len(token_metadata_cache) >= MAX_TOKEN_METADATA_CACHE:
        token_metadata_cache.pop(next(iter(token_metadata_cache)))

    token_metadata_cache[cache_key] = metadata
    return metadata


def decode_erc20_transfers(receipt):
    """Decode standard ERC-20 Transfer events from a transaction receipt.

    amount_raw is retained as a string to preserve the exact integer value.
    amount is a convenience float when token decimals are available.
    """

    transfers = []

    for log in receipt.get("logs", []):
        topics = log.get("topics", [])

        if len(topics) < 3:
            continue

        if normalize_hash(topics[0]) != TRANSFER_TOPIC:
            continue

        try:
            token_address = Web3.to_checksum_address(log["address"])

            from_topic = normalize_hash(topics[1])
            to_topic = normalize_hash(topics[2])

            sender_address = Web3.to_checksum_address(
                "0x" + from_topic[-40:]
            )
            receiver_address = Web3.to_checksum_address(
                "0x" + to_topic[-40:]
            )

            raw_amount = to_int(log.get("data", "0x0"))
            metadata = get_token_metadata(token_address)
            decimals = metadata["decimals"]

            display_amount = (
                raw_amount / (10 ** decimals)
                if decimals is not None
                else None
            )

            transfers.append({
                "token_address": token_address.lower(),
                "token_symbol": metadata["symbol"],
                "token_decimals": decimals,
                "from_address": sender_address,
                "to_address": receiver_address,
                "amount_raw": str(raw_amount),
                "amount": display_amount,
            })

        except Exception as error:
            logger.warning(
                "Could not decode an ERC-20 Transfer log: %s",
                error,
            )

    return transfers


# ============================================================
# 5. UPDATE WALLET ACTIVITY
# ============================================================

def process_transaction(tx, receipt, block, timestamp):

    sender = tx["from"].lower()
    receiver = tx["to"].lower() if tx.get("to") else None
    transaction_hash = normalize_hash(tx["hash"])
    value_eth = float(w3.from_wei(to_int(tx["value"]), "ether"))
    gas_used = to_int(receipt["gasUsed"])
    effective_gas_price = to_int(receipt.get("effectiveGasPrice", tx.get("gasPrice", 0)))
    transaction_fee_eth = float(w3.from_wei(gas_used * effective_gas_price, "ether"))
    token_transfers = decode_erc20_transfers(receipt)

    # Update the graph from this newly mined transaction before model inference.
    update_live_graph(tx, token_transfers)

    affected_wallets = {sender}
    if receiver:
        affected_wallets.add(receiver)
    for transfer in token_transfers:
        affected_wallets.add(transfer["from_address"].lower())
        affected_wallets.add(transfer["to_address"].lower())

    transaction = {
        "tx_hash": transaction_hash,
        "block_number": block.number,
        "timestamp": timestamp,
        "datetime_utc": datetime.fromtimestamp(timestamp, timezone.utc).isoformat(),
        "from_address": sender,
        "to_address": receiver,
        "value_eth": value_eth,
        "token_transfers": token_transfers,
        "gas_used": gas_used,
        "transaction_fee_eth": transaction_fee_eth,
        "status": to_int(receipt["status"]),
        "transaction_type": to_int(tx.get("type", 0)),
        "contract_created": receipt.get("contractAddress") is not None,
        "log_count": len(receipt["logs"]),
        "block_transaction_count": len(block.transactions),
        "risk_results": {},
        "affected_wallets": list(affected_wallets),
    }

    live_transactions.append(transaction)
    logger.info(
        "TX %s | %.6f ETH | %s -> %s | Token transfers: %s | Fee: %.8f ETH",
        transaction_hash, value_eth, sender, receiver,
        len(token_transfers), transaction_fee_eth,
    )
    for transfer in token_transfers:
        amount_text = (f"{transfer['amount']:g}" if transfer["amount"] is not None
                       else transfer["amount_raw"])
        logger.info("TOKEN | %s %s | %s -> %s", amount_text,
                    transfer["token_symbol"], transfer["from_address"],
                    transfer["to_address"])
    return transaction


def score_live_wallets(wallets, block_number):
    """Score every wallet touched by this block using live GraphSAGE only."""
    for wallet in sorted(wallets):
        if stop_requested.is_set():
            logger.info("Stopping live GraphSAGE scoring as requested.")
            return
        try:
            gnn_score = live_graphsage_score(wallet)
            gnn_percentile = empirical_percentile(gnn_score, gnn_reference_scores)
            label = classify_gnn_percentile(gnn_percentile)
            result = {
                "wallet_address": wallet,
                "gnn_anomaly_score": gnn_score,
                "gnn_anomaly_percentile": gnn_percentile,
                "gnn_anomaly_label": label,
                "score_status": "LIVE_BLOCK_UPDATED" if gnn_score is not None else "UNAVAILABLE",
                "block_number": block_number,
            }
            wallet_scores[wallet] = result
            logger.info(
                "LIVE GNN | Wallet: %s | Anomaly score: %s | Percentile: %s | Label: %s",
                wallet,
                f"{gnn_score:.6f}" if gnn_score is not None else "N/A",
                f"{gnn_percentile:.4f}" if gnn_percentile is not None else "N/A",
                label,
            )
        except Exception:
            logger.exception("Live GraphSAGE scoring failed for wallet %s", wallet)


# ============================================================
# 9. PROCESS NEW BLOCK USING BATCH RECEIPTS
# ============================================================

def process_block(block_number):
    if stop_requested.is_set():
        return

    block = w3.eth.get_block(
        block_number,
        full_transactions=True
    )

    if stop_requested.is_set():
        return

    timestamp = block.timestamp

    logger.info(
        "Processing block %s | Transactions: %s",
        block_number,
        len(block.transactions)
    )

    # Retrieve all receipts in a single RPC request.
    response = w3.provider.make_request(
        "eth_getBlockReceipts",
        [hex(block_number)]
    )

    if "error" in response:
        raise RuntimeError(
            f"Could not retrieve block receipts: {response['error']}"
        )

    receipts = response.get("result", [])

    # Match receipts to transactions using transaction hashes.
    receipt_map = {
        normalize_hash(receipt["transactionHash"]): receipt
        for receipt in receipts
    }

    processed = 0
    skipped = 0
    affected_wallets = set()

    for tx in block.transactions:
        if stop_requested.is_set():
            logger.info("Stopping block %s processing as requested.", block_number)
            return
        try:

            tx_hash = normalize_hash(tx["hash"])

            if tx_hash in processed_transactions:
                skipped += 1
                continue

            receipt = receipt_map.get(tx_hash)

            if receipt is None:

                logger.warning(
                    "Receipt not found for transaction: %s",
                    tx_hash
                )

                continue

            transaction = process_transaction(
                tx,
                receipt,
                block,
                timestamp
            )
            affected_wallets.update(transaction["affected_wallets"])

            processed_transactions.add(tx_hash)
            processed += 1

            if len(processed_transactions) > MAX_PROCESSED_HASHES:
                processed_transactions.pop()

        except Exception as error:

            logger.exception(
                "Could not process transaction %s: %s",
                normalize_hash(tx["hash"]),
                error
            )

    if affected_wallets:
        logger.info("Running live GraphSAGE for %s affected wallets in block %s",
                    len(affected_wallets), block_number)
        score_live_wallets(affected_wallets, block_number)

    logger.info(
        "Block %s completed | Processed: %s/%s | Skipped duplicates: %s",
        block_number,
        processed,
        len(block.transactions),
        skipped
    )


# ============================================================
# 10. WEBSOCKET MONITOR
# ============================================================

async def listen():
    stop_requested.clear()

    while not stop_requested.is_set():

        try:

            logger.info("Connecting to Alchemy WebSocket...")

            async with websockets.connect(
                WS_URL,
                ping_interval=20,
                ping_timeout=20,
                close_timeout=10
            ) as websocket:

                subscribe = {
                    "jsonrpc": "2.0",
                    "id": 1,
                    "method": "eth_subscribe",
                    "params": ["newHeads"]
                }

                await websocket.send(
                    json.dumps(subscribe)
                )

                response = json.loads(
                    await websocket.recv()
                )

                if "error" in response:
                    raise RuntimeError(response["error"])

                subscription_id = response.get("result")

                logger.info(
                    "Subscribed successfully: %s",
                    subscription_id
                )

                logger.info(
                    "ChainGuard is monitoring Ethereum Mainnet."
                )

                while not stop_requested.is_set():

                    message = await websocket.recv()

                    data = json.loads(message)

                    if "params" not in data:
                        continue

                    header = data["params"]["result"]

                    block_number = int(
                        header["number"],
                        16
                    )

                    try:

                        await asyncio.to_thread(
                            process_block,
                            block_number
                        )

                    except Exception:

                        logger.exception(
                            "Block processing failed: %s",
                            block_number
                        )

        except asyncio.CancelledError:
            raise

        except Exception:

            logger.exception(
                "Alchemy connection lost. Reconnecting in 5 seconds..."
            )

            await asyncio.sleep(5)


# ============================================================
# 11. START CHAIN GUARD
# ============================================================

async def main():

    if not w3.is_connected():

        raise ConnectionError(
            "Could not connect to Ethereum through Alchemy HTTP."
        )

    logger.info("Alchemy HTTP connection successful.")

    logger.info("Loading trained GraphSAGE model and baseline graph...")
    load_live_graphsage()

    logger.info("Loading live monitoring engine...")

    await listen()


if __name__ == "__main__":

    try:

        asyncio.run(main())

    except KeyboardInterrupt:

        logger.info("ChainGuard monitoring stopped.")
