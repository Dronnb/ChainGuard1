
import pandas as pd
from scipy.stats import spearmanr
from pathlib import Path

BASE = Path(__file__).resolve().parent
DATA = BASE / "data"

FILE = DATA / "alchemy_hybrid_wallet_scores.csv"

df = pd.read_csv(FILE)

required = [
    "wallet_address",
    "cnn_fraud_score",
    "gnn_anomaly_score",
    "cnn_risk_percentile",
    "gnn_anomaly_percentile",
    "hybrid_risk_score",
]

missing = [c for c in required if c not in df.columns]

if missing:
    raise ValueError(f"Missing columns: {missing}")

print("\n========== HYBRID MODEL VALIDATION ==========")

print("Total overlapping wallets:", len(df))

# 1. Score distributions
print("\n1. SCORE DISTRIBUTIONS")

print(
    df[
        [
            "cnn_fraud_score",
            "gnn_anomaly_score",
            "cnn_risk_percentile",
            "gnn_anomaly_percentile",
            "hybrid_risk_score",
        ]
    ].describe().round(4)
)

# 2. Correlation between CNN and GNN rankings
correlation = spearmanr(
    df["cnn_risk_percentile"],
    df["gnn_anomaly_percentile"]
)

print("\n2. CNN-GNN RANK CORRELATION")
print("Spearman correlation:", round(correlation.statistic, 4))
print("P-value:", correlation.pvalue)

# 3. Compare top 5% from each method
count = max(1, int(len(df) * 0.05))

cnn_top = set(
    df.nlargest(count, "cnn_risk_percentile")["wallet_address"]
)

gnn_top = set(
    df.nlargest(count, "gnn_anomaly_percentile")["wallet_address"]
)

hybrid_top = set(
    df.nlargest(count, "hybrid_risk_score")["wallet_address"]
)

print("\n3. TOP 5% COMPARISON")
print("CNN top 5%:", len(cnn_top))
print("GNN top 5%:", len(gnn_top))
print("Hybrid top 5%:", len(hybrid_top))
print("CNN-GNN overlap:", len(cnn_top & gnn_top))
print("CNN-Hybrid overlap:", len(cnn_top & hybrid_top))
print("GNN-Hybrid overlap:", len(gnn_top & hybrid_top))

# 4. Contribution to hybrid score
print("\n4. AVERAGE SCORES OF HYBRID TOP 5%")

top = df.nlargest(count, "hybrid_risk_score")

print(
    top[
        [
            "cnn_fraud_score",
            "cnn_risk_percentile",
            "gnn_anomaly_score",
            "gnn_anomaly_percentile",
            "hybrid_risk_score",
        ]
    ].mean().round(4)
)

# 5. Highest priority wallets
print("\n5. TOP 10 HIGH-PRIORITY WALLETS")

print(
    top[
        [
            "wallet_address",
            "cnn_fraud_score",
            "gnn_anomaly_score",
            "hybrid_risk_score",
        ]
    ].head(10).to_string(index=False)
)

print("\nValidation completed.")
