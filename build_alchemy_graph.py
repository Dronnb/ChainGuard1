
import pandas as pd
import numpy as np
from pathlib import Path

# --------------------------------------------------
# PATHS
# --------------------------------------------------

BASE = Path(__file__).resolve().parent
DATA = BASE / "data"

INPUT_FILE = DATA / "alchemy_transactions.csv"

NODES_FILE = DATA / "alchemy_graph_nodes.csv"
EDGES_FILE = DATA / "alchemy_graph_edges.csv"

CHUNK_SIZE = 100_000

if not INPUT_FILE.exists():
    raise FileNotFoundError(INPUT_FILE)

# Protect existing graph files
if NODES_FILE.exists() or EDGES_FILE.exists():
    raise FileExistsError(
        "Alchemy graph output already exists. "
        "Back it up or rename it before rebuilding."
    )

# --------------------------------------------------
# READ AND AGGREGATE TRANSFER RECORDS
# --------------------------------------------------

print("Building graph from Alchemy dataset...")

partial_groups = []

usecols = [
    "tx_hash",
    "from_address",
    "to_address",
    "category",
    "value",
]

for chunk_number, chunk in enumerate(
    pd.read_csv(
        INPUT_FILE,
        usecols=usecols,
        chunksize=CHUNK_SIZE
    ),
    start=1
):

    # Normalize addresses and categories
    for col in ["from_address", "to_address"]:
        chunk[col] = (
            chunk[col]
            .astype("string")
            .str.lower()
            .str.strip()
        )
        chunk[col] = chunk[col].replace("", pd.NA)

    chunk["category"] = (
        chunk["category"].astype(str).str.lower()
    )

    # Keep only the three requested categories
    chunk = chunk[
        chunk["category"].isin(
            ["external", "internal", "erc20"]
        )
    ].copy()

    # A directed edge requires both endpoints
    chunk = chunk.dropna(
        subset=["from_address", "to_address"]
    )

    chunk["value"] = pd.to_numeric(
        chunk["value"], errors="coerce"
    )

    # ERC-20 amounts are NOT ETH.
    # Only external and internal values contribute to ETH totals.
    chunk["eth_value"] = np.where(
        chunk["category"].isin(["external", "internal"]),
        chunk["value"].fillna(0),
        0.0
    )

    grouped = (
        chunk.groupby(
            [
                "from_address",
                "to_address",
                "category"
            ],
            observed=True
        )
        .agg(
            event_count=("tx_hash", "size"),
            unique_tx_count=("tx_hash", "nunique"),
            eth_value=("eth_value", "sum")
        )
        .reset_index()
    )

    partial_groups.append(grouped)

    print(
        f"Processed chunk {chunk_number} | "
        f"Input records: {len(chunk):,}"
    )

    del chunk, grouped

if not partial_groups:
    raise ValueError("No valid wallet transfers found.")

# --------------------------------------------------
# COMBINE CHUNK AGGREGATES
# --------------------------------------------------

print("\nCombining graph edges...")

combined = pd.concat(
    partial_groups,
    ignore_index=True
)

del partial_groups

# Blocks are in non-overlapping chunks, so a transaction
# cannot occur in two different chunks.
edges_long = (
    combined.groupby(
        [
            "from_address",
            "to_address",
            "category"
        ],
        observed=True
    )
    .agg(
        event_count=("event_count", "sum"),
        unique_tx_count=("unique_tx_count", "sum"),
        eth_value=("eth_value", "sum")
    )
    .reset_index()
)

del combined

# --------------------------------------------------
# PIVOT INTO ONE DIRECTED EDGE PER WALLET PAIR
# --------------------------------------------------

edges = edges_long.pivot(
    index=["from_address", "to_address"],
    columns="category",
    values=[
        "event_count",
        "unique_tx_count",
        "eth_value"
    ]
)

edges.columns = [
    f"{category}_{metric}"
    for metric, category in edges.columns
]

edges = edges.reset_index()
edges.columns.name = None

expected_columns = [
    "external_event_count",
    "external_unique_tx_count",
    "external_eth_value",
    "internal_event_count",
    "internal_unique_tx_count",
    "internal_eth_value",
    "erc20_event_count",
    "erc20_unique_tx_count",
]

for col in expected_columns:
    if col not in edges.columns:
        edges[col] = 0

edges[expected_columns] = (
    edges[expected_columns].fillna(0)
)

# --------------------------------------------------
# BUILD WALLET NODES FROM DIRECTED EDGES
# --------------------------------------------------

print("Building wallet nodes...")

outgoing = edges.groupby("from_address").agg(
    outgoing_degree=("to_address", "nunique"),

    outgoing_external_events=(
        "external_event_count", "sum"
    ),
    outgoing_external_transactions=(
        "external_unique_tx_count", "sum"
    ),
    outgoing_internal_events=(
        "internal_event_count", "sum"
    ),
    outgoing_internal_transactions=(
        "internal_unique_tx_count", "sum"
    ),
    outgoing_erc20_events=(
        "erc20_event_count", "sum"
    ),
    outgoing_erc20_transactions=(
        "erc20_unique_tx_count", "sum"
    ),
    outgoing_eth=(
        "external_eth_value", "sum"
    ),
)

incoming = edges.groupby("to_address").agg(
    incoming_degree=("from_address", "nunique"),

    incoming_external_events=(
        "external_event_count", "sum"
    ),
    incoming_external_transactions=(
        "external_unique_tx_count", "sum"
    ),
    incoming_internal_events=(
        "internal_event_count", "sum"
    ),
    incoming_internal_transactions=(
        "internal_unique_tx_count", "sum"
    ),
    incoming_erc20_events=(
        "erc20_event_count", "sum"
    ),
    incoming_erc20_transactions=(
        "erc20_unique_tx_count", "sum"
    ),
    incoming_eth=(
        "external_eth_value", "sum"
    ),
)

nodes = outgoing.join(incoming, how="outer")

nodes.index.name = "wallet_address"

nodes = nodes.fillna(0).reset_index()

# --------------------------------------------------
# SAVE NEW GRAPH
# --------------------------------------------------

print("\nSaving graph files...")

edges.to_csv(EDGES_FILE, index=False)
nodes.to_csv(NODES_FILE, index=False)

# --------------------------------------------------
# SUMMARY
# --------------------------------------------------

print("\n========== ALCHEMY GRAPH RESULTS ==========")

print("Wallet nodes:", len(nodes))
print("Directed edges:", len(edges))

print(
    "External transfer events:",
    int(edges["external_event_count"].sum())
)

print(
    "Internal transfer events:",
    int(edges["internal_event_count"].sum())
)

print(
    "ERC-20 transfer events:",
    int(edges["erc20_event_count"].sum())
)

print("\nSaved files:")
print(NODES_FILE)
print(EDGES_FILE)

print("\nGraph construction completed!")
