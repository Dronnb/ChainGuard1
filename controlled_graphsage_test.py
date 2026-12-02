
import random
from pathlib import Path

import numpy as np
import pandas as pd
import scipy.sparse as sp
from scipy.stats import spearmanr

import torch
import torch.nn as nn
from sklearn.preprocessing import StandardScaler

# --------------------------------------------------
# Configuration
# --------------------------------------------------

BASE = Path(__file__).resolve().parent
DATA = BASE / "data"
MODELS = BASE / "models"

NODES_FILE = DATA / "alchemy_graph_nodes.csv"
EDGES_FILE = DATA / "alchemy_graph_edges.csv"

EPOCHS = 12
LEARNING_RATE = 0.001
SEED = 42

DEVICE = torch.device("cpu")

random.seed(SEED)
np.random.seed(SEED)
torch.manual_seed(SEED)

# --------------------------------------------------
# Load data
# --------------------------------------------------

print("Loading wallet data...")

nodes = pd.read_csv(NODES_FILE)
edges = pd.read_csv(EDGES_FILE)

feature_cols = [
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

wallet_to_id = {
    address: i
    for i, address in enumerate(nodes["wallet_address"])
}

num_nodes = len(nodes)
num_features = len(feature_cols)

print("Wallet nodes:", num_nodes)
print("Graph edges:", len(edges))

# --------------------------------------------------
# Prepare shared features
# --------------------------------------------------

print("\nPreparing shared wallet features...")

X = nodes[feature_cols].fillna(0).astype(float)
X = np.log1p(X.clip(lower=0))

scaler = StandardScaler()
X_scaled = scaler.fit_transform(X).astype(np.float32)

x_tensor = torch.tensor(
    X_scaled,
    dtype=torch.float32,
    device=DEVICE
)

# --------------------------------------------------
# Build normalized undirected adjacency
# Same graph used by GraphSAGE
# --------------------------------------------------

print("\nBuilding wallet adjacency matrix...")

source = edges["from_address"].map(wallet_to_id)
target = edges["to_address"].map(wallet_to_id)

valid = source.notna() & target.notna()

source = source[valid].astype(np.int64).to_numpy()
target = target[valid].astype(np.int64).to_numpy()

row = np.concatenate([source, target])
col = np.concatenate([target, source])

adj = sp.coo_matrix(
    (
        np.ones(len(row), dtype=np.float32),
        (row, col)
    ),
    shape=(num_nodes, num_nodes)
).tocsr()

# Remove duplicate connections and add self-loops
adj.data[:] = 1.0
adj.setdiag(1.0)
adj.eliminate_zeros()

# Symmetric degree normalization
degree = np.asarray(adj.sum(axis=1)).flatten()
degree_inv_sqrt = np.power(degree, -0.5)

degree_inv_sqrt[
    ~np.isfinite(degree_inv_sqrt)
] = 0.0

D = sp.diags(degree_inv_sqrt)

adj_norm = (D @ adj @ D).tocoo()

indices = torch.tensor(
    np.vstack([adj_norm.row, adj_norm.col]),
    dtype=torch.long
)

values = torch.tensor(
    adj_norm.data,
    dtype=torch.float32
)

adj_tensor = torch.sparse_coo_tensor(
    indices,
    values,
    size=adj_norm.shape
).coalesce().to(DEVICE)

print("Adjacency prepared.")

# --------------------------------------------------
# Identical model architecture for both experiments
# --------------------------------------------------

class ControlledAutoencoder(nn.Module):

    def __init__(self, input_dim=16):
        super().__init__()

        self.fc1 = nn.Linear(input_dim * 2, 32)
        self.fc2 = nn.Linear(32 * 2, 16)

        self.decoder = nn.Sequential(
            nn.Linear(16, 32),
            nn.ReLU(),
            nn.Linear(32, input_dim)
        )

    def forward(self, x, adjacency, use_neighbors):

        if use_neighbors:
            aggregate_x = torch.sparse.mm(adjacency, x)
        else:
            aggregate_x = torch.zeros_like(x)

        h1 = torch.relu(
            self.fc1(
                torch.cat([x, aggregate_x], dim=1)
            )
        )

        if use_neighbors:
            aggregate_h1 = torch.sparse.mm(
                adjacency, h1
            )
        else:
            aggregate_h1 = torch.zeros_like(h1)

        h2 = torch.relu(
            self.fc2(
                torch.cat([h1, aggregate_h1], dim=1)
            )
        )

        reconstructed = self.decoder(h2)

        return reconstructed


# --------------------------------------------------
# Train and score one model
# --------------------------------------------------

def train_model(model_name, use_neighbors):

    print(f"\nTraining {model_name}...")

    # Identical initialization for both models
    torch.manual_seed(SEED)
    np.random.seed(SEED)
    random.seed(SEED)

    model = ControlledAutoencoder(
        input_dim=num_features
    ).to(DEVICE)

    optimizer = torch.optim.Adam(
        model.parameters(),
        lr=LEARNING_RATE
    )

    criterion = nn.MSELoss()

    for epoch in range(EPOCHS):

        model.train()
        optimizer.zero_grad()

        reconstructed = model(
            x_tensor,
            adj_tensor,
            use_neighbors
        )

        loss = criterion(reconstructed, x_tensor)

        loss.backward()
        optimizer.step()

        print(
            f"{model_name} - "
            f"Epoch {epoch + 1}/{EPOCHS} "
            f"Loss: {loss.item():.6f}"
        )

    # Calculate per-wallet reconstruction errors
    model.eval()

    with torch.no_grad():

        reconstructed = model(
            x_tensor,
            adj_tensor,
            use_neighbors
        )

        errors = torch.mean(
            (reconstructed - x_tensor) ** 2,
            dim=1
        )

    scores = errors.cpu().numpy()

    model_path = (
        MODELS / f"{model_name.lower().replace(' ', '_')}.pt"
    )

    torch.save(model.state_dict(), model_path)

    print("Saved model:", model_path)

    return scores


# --------------------------------------------------
# Run controlled experiments
# --------------------------------------------------

feature_scores = train_model(
    "Feature Only Controlled",
    use_neighbors=False
)

graph_scores = train_model(
    "GraphSAGE Controlled",
    use_neighbors=True
)

# --------------------------------------------------
# Compare rankings
# --------------------------------------------------

results = pd.DataFrame({
    "wallet_address": nodes["wallet_address"],
    "feature_only_score": feature_scores,
    "graphsage_score": graph_scores
})

results["feature_only_percentile"] = (
    results["feature_only_score"].rank(pct=True)
)

results["graphsage_percentile"] = (
    results["graphsage_score"].rank(pct=True)
)

correlation = spearmanr(
    results["feature_only_percentile"],
    results["graphsage_percentile"]
)

count = max(1, int(len(results) * 0.05))

feature_top = set(
    results.nlargest(
        count, "feature_only_percentile"
    )["wallet_address"]
)

graph_top = set(
    results.nlargest(
        count, "graphsage_percentile"
    )["wallet_address"]
)

print("\n========== CONTROLLED EXPERIMENT RESULTS ==========")

print("\nSpearman rank correlation:",
      round(correlation.statistic, 4))

print("\nTop 5% comparison")
print("Feature-only:", len(feature_top))
print("GraphSAGE:", len(graph_top))
print("Overlap:", len(feature_top & graph_top))
print("Feature-only unique:", len(feature_top - graph_top))
print("GraphSAGE unique:", len(graph_top - feature_top))

output_file = DATA / "controlled_graphsage_comparison.csv"

results.to_csv(output_file, index=False)

print("\nSaved comparison:", output_file)
print("\nControlled experiment completed.")
