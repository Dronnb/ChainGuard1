
import pandas as pd
import numpy as np
from pathlib import Path

from sklearn.ensemble import IsolationForest
from sklearn.preprocessing import StandardScaler
from scipy.stats import spearmanr

BASE = Path(__file__).resolve().parent
DATA = BASE / "data"

NODES_FILE = DATA / "alchemy_graph_nodes.csv"
GNN_FILE = DATA / "alchemy_gnn_wallet_scores.csv"

# Load graph nodes and GraphSAGE scores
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

# Ensure identical wallet order and population
df = nodes.merge(
    gnn[["wallet_address", "gnn_anomaly_score",
         "gnn_anomaly_percentile"]],
    on="wallet_address",
    how="inner"
)

print("Wallets being compared:", len(df))

# Prepare features exactly as in GraphSAGE preprocessing:
# log1p followed by StandardScaler
X = df[feature_cols].fillna(0).astype(float)
X = np.log1p(X.clip(lower=0))

scaler = StandardScaler()
X_scaled = scaler.fit_transform(X)

# Train Isolation Forest
print("\nTraining Isolation Forest...")

model = IsolationForest(
    n_estimators=100,
    contamination=0.05,
    random_state=42,
    n_jobs=-1
)

model.fit(X_scaled)

# Lower decision_function = more anomalous
df["if_anomaly_score"] = -model.decision_function(X_scaled)

# Convert anomaly scores to percentiles
df["if_anomaly_percentile"] = (
    df["if_anomaly_score"].rank(pct=True)
)

# Compare rankings
correlation = spearmanr(
    df["gnn_anomaly_percentile"],
    df["if_anomaly_percentile"]
)

print("\n========== GRAPHSAGE vs ISOLATION FOREST ==========")

print("\n1. SPEARMAN RANK CORRELATION")
print("Correlation:", round(correlation.statistic, 4))
print("P-value:", correlation.pvalue)

# Top 5% comparison
count = max(1, int(len(df) * 0.05))

gnn_top = set(
    df.nlargest(count, "gnn_anomaly_percentile")["wallet_address"]
)

if_top = set(
    df.nlargest(count, "if_anomaly_percentile")["wallet_address"]
)

print("\n2. TOP 5% ANOMALY COMPARISON")
print("GraphSAGE top 5%:", len(gnn_top))
print("Isolation Forest top 5%:", len(if_top))
print("Overlap:", len(gnn_top & if_top))
print("GraphSAGE unique:", len(gnn_top - if_top))
print("Isolation Forest unique:", len(if_top - gnn_top))

# Save results
output_cols = [
    "wallet_address",
    "gnn_anomaly_score",
    "gnn_anomaly_percentile",
    "if_anomaly_score",
    "if_anomaly_percentile",
]

output_file = DATA / "graph_model_comparison.csv"
df[output_cols].to_csv(output_file, index=False)

print("\nSaved comparison:", output_file)
print("\nComparison completed.")
