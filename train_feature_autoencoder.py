
import random
import joblib
from pathlib import Path

import numpy as np
import pandas as pd
import torch
import torch.nn as nn
from torch.utils.data import DataLoader, TensorDataset

from scipy.stats import spearmanr

# --------------------------------------------------
# Configuration
# --------------------------------------------------

BASE = Path(__file__).resolve().parent
DATA = BASE / "data"
MODELS = BASE / "models"

NODES_FILE = DATA / "alchemy_graph_nodes.csv"
GNN_FILE = DATA / "alchemy_gnn_wallet_scores.csv"
SCALER_FILE = MODELS / "graphsage_scaler.pkl"

OUTPUT_FILE = DATA / "feature_autoencoder_scores.csv"
MODEL_FILE = MODELS / "feature_autoencoder.pt"

EPOCHS = 12
BATCH_SIZE = 8192
LEARNING_RATE = 0.001
SEED = 42

random.seed(SEED)
np.random.seed(SEED)
torch.manual_seed(SEED)

# --------------------------------------------------
# Device
# --------------------------------------------------

device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
print("Device:", device)

# --------------------------------------------------
# Load data
# --------------------------------------------------

print("\nLoading wallet data...")

nodes = pd.read_csv(NODES_FILE)
gnn = pd.read_csv(GNN_FILE)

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

df = nodes.merge(
    gnn[["wallet_address", "gnn_anomaly_score",
         "gnn_anomaly_percentile"]],
    on="wallet_address",
    how="inner"
)

print("Wallets:", len(df))

# --------------------------------------------------
# Preprocessing
# Use the exact saved GraphSAGE scaler
# --------------------------------------------------

print("\nPreparing wallet features...")

X = df[feature_cols].fillna(0).astype(float)
X = np.log1p(X.clip(lower=0))

scaler = joblib.load(SCALER_FILE)

X_scaled = scaler.transform(X).astype(np.float32)

dataset = TensorDataset(torch.from_numpy(X_scaled))

loader = DataLoader(
    dataset,
    batch_size=BATCH_SIZE,
    shuffle=True,
    num_workers=0
)

# --------------------------------------------------
# Feature-only autoencoder
# No graph or neighbour information
# --------------------------------------------------

class FeatureAutoencoder(nn.Module):
    def __init__(self, input_dim=16):
        super().__init__()

        self.encoder = nn.Sequential(
            nn.Linear(input_dim, 32),
            nn.ReLU(),
            nn.Linear(32, 16),
            nn.ReLU(),
            nn.Linear(16, 8)
        )

        self.decoder = nn.Sequential(
            nn.Linear(8, 16),
            nn.ReLU(),
            nn.Linear(16, 32),
            nn.ReLU(),
            nn.Linear(32, input_dim)
        )

    def forward(self, x):
        encoded = self.encoder(x)
        reconstructed = self.decoder(encoded)
        return reconstructed


model = FeatureAutoencoder(input_dim=len(feature_cols)).to(device)

criterion = nn.MSELoss()
optimizer = torch.optim.Adam(
    model.parameters(),
    lr=LEARNING_RATE
)

# --------------------------------------------------
# Training
# --------------------------------------------------

print("\nTraining feature-only autoencoder...")

for epoch in range(EPOCHS):
    model.train()
    total_loss = 0.0
    total_samples = 0

    for (batch,) in loader:
        batch = batch.to(device)

        optimizer.zero_grad()

        reconstructed = model(batch)
        loss = criterion(reconstructed, batch)

        loss.backward()
        optimizer.step()

        total_loss += loss.item() * len(batch)
        total_samples += len(batch)

    avg_loss = total_loss / total_samples

    print(
        f"Epoch {epoch + 1}/{EPOCHS} "
        f"Loss: {avg_loss:.6f}"
    )

# --------------------------------------------------
# Calculate anomaly scores
# --------------------------------------------------

print("\nGenerating anomaly scores...")

model.eval()
scores = []

with torch.no_grad():
    for (batch,) in loader:
        batch = batch.to(device)

        reconstructed = model(batch)

        errors = torch.mean(
            (reconstructed - batch) ** 2,
            dim=1
        )

        scores.extend(errors.cpu().numpy())

df["feature_ae_anomaly_score"] = scores

df["feature_ae_anomaly_percentile"] = (
    df["feature_ae_anomaly_score"].rank(pct=True)
)

# --------------------------------------------------
# Compare with GraphSAGE
# --------------------------------------------------

correlation = spearmanr(
    df["gnn_anomaly_percentile"],
    df["feature_ae_anomaly_percentile"]
)

count = max(1, int(len(df) * 0.05))

gnn_top = set(
    df.nlargest(count, "gnn_anomaly_percentile")["wallet_address"]
)

ae_top = set(
    df.nlargest(count, "feature_ae_anomaly_percentile")["wallet_address"]
)

print("\n========== GRAPHSAGE vs FEATURE AUTOENCODER ==========")

print("\nSpearman rank correlation:",
      round(correlation.statistic, 4))

print("\nTop 5% comparison")
print("GraphSAGE:", len(gnn_top))
print("Feature autoencoder:", len(ae_top))
print("Overlap:", len(gnn_top & ae_top))
print("GraphSAGE unique:", len(gnn_top - ae_top))
print("Feature AE unique:", len(ae_top - gnn_top))

# --------------------------------------------------
# Save results
# --------------------------------------------------

df[[
    "wallet_address",
    "gnn_anomaly_score",
    "gnn_anomaly_percentile",
    "feature_ae_anomaly_score",
    "feature_ae_anomaly_percentile"
]].to_csv(OUTPUT_FILE, index=False)

torch.save(model.state_dict(), MODEL_FILE)

print("\nSaved scores:", OUTPUT_FILE)
print("Saved model:", MODEL_FILE)
print("\nExperiment completed.")
