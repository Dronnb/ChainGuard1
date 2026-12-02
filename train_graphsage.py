
import numpy as np
import pandas as pd
import torch
import torch.nn as nn
import scipy.sparse as sp
import joblib

from pathlib import Path
from sklearn.preprocessing import StandardScaler

# ==================================================
# 1. PATHS AND SETTINGS
# ==================================================

BASE = Path(__file__).resolve().parent
DATA = BASE / "data"
MODELS = BASE / "models"

MODELS.mkdir(exist_ok=True)

NODES_FILE = DATA / "alchemy_graph_nodes.csv"
EDGES_FILE = DATA / "alchemy_graph_edges.csv"
CNN_FILE = DATA / "alchemy_cnn_wallet_predictions.csv"

GNN_OUTPUT = DATA / "alchemy_gnn_wallet_scores.csv"
HYBRID_OUTPUT = DATA / "alchemy_hybrid_wallet_scores.csv"

MODEL_OUTPUT = MODELS / "graphsage_autoencoder.pt"
SCALER_OUTPUT = MODELS / "graphsage_scaler.pkl"

EPOCHS = 12
LEARNING_RATE = 0.001
HIDDEN_DIM = 32
EMBED_DIM = 16

# Initial review threshold, not a fraud probability.
TOP_ANOMALY_PERCENT = 0.05

# ==================================================
# 2. NODE FEATURES
# ==================================================

FEATURES = [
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

# ==================================================
# 3. GRAPHSAGE AUTOENCODER
# ==================================================

class GraphSAGEAutoencoder(nn.Module):

    def __init__(self, input_dim):
        super().__init__()

        # First neighborhood aggregation layer
        self.layer1 = nn.Linear(
            input_dim * 2,
            HIDDEN_DIM
        )

        # Second neighborhood aggregation layer
        self.layer2 = nn.Linear(
            HIDDEN_DIM * 2,
            EMBED_DIM
        )

        # Reconstruct original wallet features
        self.decoder = nn.Linear(
            EMBED_DIM,
            input_dim
        )

        self.relu = nn.ReLU()
        self.dropout = nn.Dropout(0.1)

    def forward(self, x, adjacency):

        # Aggregate first-hop neighbors
        neighbor1 = torch.sparse.mm(
            adjacency, x
        )

        h1 = self.relu(
            self.layer1(
                torch.cat([x, neighbor1], dim=1)
            )
        )

        h1 = self.dropout(h1)

        # Aggregate second-hop neighbors
        neighbor2 = torch.sparse.mm(
            adjacency, h1
        )

        h2 = self.relu(
            self.layer2(
                torch.cat([h1, neighbor2], dim=1)
            )
        )

        reconstruction = self.decoder(h2)

        return h2, reconstruction


# ==================================================
# 4. LOAD GRAPH DATA
# ==================================================

print("Loading Alchemy graph...")

nodes = pd.read_csv(NODES_FILE)
edges = pd.read_csv(EDGES_FILE)

required_node_cols = ["wallet_address"] + FEATURES
required_edge_cols = ["from_address", "to_address"]

missing_nodes = [
    c for c in required_node_cols
    if c not in nodes.columns
]

missing_edges = [
    c for c in required_edge_cols
    if c not in edges.columns
]

if missing_nodes or missing_edges:
    raise ValueError(
        f"Missing node columns: {missing_nodes}\n"
        f"Missing edge columns: {missing_edges}"
    )

nodes["wallet_address"] = (
    nodes["wallet_address"]
    .astype(str)
    .str.lower()
    .str.strip()
)

edges["from_address"] = (
    edges["from_address"]
    .astype(str)
    .str.lower()
    .str.strip()
)

edges["to_address"] = (
    edges["to_address"]
    .astype(str)
    .str.lower()
    .str.strip()
)

nodes = nodes.drop_duplicates(
    subset="wallet_address"
).reset_index(drop=True)

print("Wallet nodes:", len(nodes))
print("Graph edges:", len(edges))

# ==================================================
# 5. PREPARE NODE FEATURES
# ==================================================

print("\nPreparing wallet features...")

X = nodes[FEATURES].apply(
    pd.to_numeric,
    errors="coerce"
)

X = X.replace(
    [np.inf, -np.inf],
    np.nan
).fillna(0)

# All these graph features should be non-negative.
# Log transform reduces the effect of extreme counts/values.
X = np.log1p(X.clip(lower=0))

scaler = StandardScaler()

X_scaled = scaler.fit_transform(X).astype(
    np.float32
)

joblib.dump(scaler, SCALER_OUTPUT)

# ==================================================
# 6. CREATE ADJACENCY MATRIX
# ==================================================

print("\nBuilding adjacency matrix...")

wallet_to_id = pd.Series(
    np.arange(len(nodes)),
    index=nodes["wallet_address"]
)

source = edges["from_address"].map(wallet_to_id)
target = edges["to_address"].map(wallet_to_id)

valid = source.notna() & target.notna()

source = source[valid].astype(np.int64).to_numpy()
target = target[valid].astype(np.int64).to_numpy()

num_nodes = len(nodes)

# Undirected neighborhood aggregation.
# Directional activity is retained in node features.
adjacency = sp.coo_matrix(
    (
        np.ones(len(source), dtype=np.float32),
        (source, target)
    ),
    shape=(num_nodes, num_nodes)
).tocsr()

# Make adjacency symmetric
adjacency = adjacency.maximum(adjacency.T)

# Add self-loops
adjacency = adjacency + sp.eye(
    num_nodes,
    dtype=np.float32,
    format="csr"
)

# Mean aggregation using row normalization
degree = np.asarray(
    adjacency.sum(axis=1)
).flatten()

inverse_degree = 1.0 / np.maximum(degree, 1)

adjacency = (
    sp.diags(inverse_degree) @ adjacency
).tocoo()

indices = torch.tensor(
    np.vstack([
        adjacency.row,
        adjacency.col
    ]),
    dtype=torch.long
)

values = torch.tensor(
    adjacency.data,
    dtype=torch.float32
)

A = torch.sparse_coo_tensor(
    indices,
    values,
    size=adjacency.shape
).coalesce()

# ==================================================
# 7. PREPARE TENSORS
# ==================================================

device = torch.device(
    "cuda" if torch.cuda.is_available() else "cpu"
)

print("\nDevice:", device)

x = torch.tensor(
    X_scaled,
    dtype=torch.float32,
    device=device
)

A = A.to(device)

# ==================================================
# 8. TRAIN UNSUPERVISED GRAPHSAGE
# ==================================================

print("\nTraining GraphSAGE autoencoder...")

model = GraphSAGEAutoencoder(
    input_dim=len(FEATURES)
).to(device)

optimizer = torch.optim.Adam(
    model.parameters(),
    lr=LEARNING_RATE
)

loss_function = nn.MSELoss()

for epoch in range(EPOCHS):

    model.train()

    optimizer.zero_grad(set_to_none=True)

    embeddings, reconstructed = model(x, A)

    loss = loss_function(reconstructed, x)

    loss.backward()

    optimizer.step()

    print(
        f"Epoch {epoch + 1}/{EPOCHS} "
        f"- Reconstruction Loss: {loss.item():.6f}"
    )

# ==================================================
# 9. GENERATE GRAPH ANOMALY SCORES
# ==================================================

print("\nGenerating wallet anomaly scores...")

model.eval()

with torch.no_grad():

    embeddings, reconstructed = model(x, A)

    # Per-wallet reconstruction error
    errors = torch.mean(
        (reconstructed - x) ** 2,
        dim=1
    )

    anomaly_scores = errors.cpu().numpy()

    embeddings = embeddings.cpu().numpy()

nodes["gnn_anomaly_score"] = anomaly_scores

# Higher percentile means more unusual reconstruction error.
nodes["gnn_anomaly_percentile"] = (
    nodes["gnn_anomaly_score"].rank(pct=True)
)

gnn_cutoff = nodes["gnn_anomaly_score"].quantile(
    1 - TOP_ANOMALY_PERCENT
)

nodes["gnn_flag"] = np.where(
    nodes["gnn_anomaly_score"] >= gnn_cutoff,
    "Anomalous",
    "Not Flagged"
)

nodes.to_csv(
    GNN_OUTPUT,
    index=False
)

# ==================================================
# 10. SAVE TRAINED MODEL
# ==================================================

torch.save(
    {
        "model_state_dict": model.cpu().state_dict(),
        "input_features": FEATURES,
        "hidden_dim": HIDDEN_DIM,
        "embedding_dim": EMBED_DIM,
        "epochs": EPOCHS,
    },
    MODEL_OUTPUT
)

# ==================================================
# 11. HYBRID CNN + GNN DETECTION
# ==================================================

print("\nPreparing hybrid CNN + GNN results...")

if CNN_FILE.exists():

    cnn = pd.read_csv(CNN_FILE)

    required_cnn = [
        "wallet_address",
        "cnn_fraud_score"
    ]

    if not all(c in cnn.columns for c in required_cnn):
        raise ValueError(
            "CNN prediction file is missing required columns."
        )

    cnn["wallet_address"] = (
        cnn["wallet_address"]
        .astype(str)
        .str.lower()
        .str.strip()
    )

    cnn = cnn[
        ["wallet_address", "cnn_fraud_score"]
    ].drop_duplicates("wallet_address")

    hybrid = nodes[
        [
            "wallet_address",
            "gnn_anomaly_score",
            "gnn_anomaly_percentile",
        ]
    ].merge(
        cnn,
        on="wallet_address",
        how="inner"
    )

    if len(hybrid) > 0:

        # Convert CNN score into a percentile ranking.
        hybrid["cnn_risk_percentile"] = (
            hybrid["cnn_fraud_score"].rank(pct=True)
        )

        # Equal weighting for initial investigation priority.
        hybrid["hybrid_risk_score"] = (
            0.5 * hybrid["cnn_risk_percentile"]
            + 0.5 * hybrid["gnn_anomaly_percentile"]
        )

        hybrid_cutoff = hybrid[
            "hybrid_risk_score"
        ].quantile(1 - TOP_ANOMALY_PERCENT)

        hybrid["hybrid_classification"] = np.where(
            hybrid["hybrid_risk_score"] >= hybrid_cutoff,
            "High Priority - Suspicious Candidate",
            "Lower Priority"
        )

        hybrid = hybrid.sort_values(
            "hybrid_risk_score",
            ascending=False
        )

        hybrid.to_csv(
            HYBRID_OUTPUT,
            index=False
        )

        print("CNN-GNN overlapping wallets:", len(hybrid))
        print("\nHybrid classification:")
        print(
            hybrid["hybrid_classification"].value_counts()
        )

        print("\nHybrid output:", HYBRID_OUTPUT)

    else:
        print("No overlapping CNN and graph wallets.")

else:
    print(
        "CNN prediction file not found. "
        "GNN results were still generated."
    )

# ==================================================
# 12. FINAL SUMMARY
# ==================================================

print("\n========== GRAPHSAGE RESULTS ==========")

print("Wallets analysed:", len(nodes))

print(
    "Anomalous wallets:",
    int((nodes["gnn_flag"] == "Anomalous").sum())
)

print(
    "Average anomaly score:",
    round(float(np.mean(anomaly_scores)), 6)
)

print("\nSaved GNN scores:", GNN_OUTPUT)
print("Saved GNN model:", MODEL_OUTPUT)
print("Saved scaler:", SCALER_OUTPUT)

print("\nGraphSAGE training completed.")
print(
    "IMPORTANT: Anomaly scores indicate unusual patterns, "
    "not verified fraud."
)
