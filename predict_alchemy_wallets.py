
import pandas as pd
import numpy as np
import torch
import torch.nn as nn
import joblib

from pathlib import Path

# --------------------------------------------------
# PATHS
# --------------------------------------------------

BASE = Path(__file__).resolve().parent
DATA = BASE / "data"
MODELS = BASE / "models"

TX_FILE = DATA / "alchemy_transactions.csv"
MODEL_FILE = MODELS / "compatible_wallet_cnn.pt"
IMPUTER_FILE = MODELS / "compatible_imputer.pkl"
SCALER_FILE = MODELS / "compatible_scaler.pkl"

OUTPUT_FILE = DATA / "alchemy_cnn_wallet_predictions.csv"

# --------------------------------------------------
# CNN ARCHITECTURE - SAME AS TRAINING
# --------------------------------------------------

class WalletCNN(nn.Module):

    def __init__(self, n_features):
        super().__init__()

        self.conv = nn.Sequential(
            nn.Conv1d(1, 16, kernel_size=3, padding=1),
            nn.ReLU(),
            nn.MaxPool1d(2),
            nn.Conv1d(16, 32, kernel_size=3, padding=1),
            nn.ReLU(),
            nn.AdaptiveAvgPool1d(1),
            nn.Flatten(),
        )

        self.classifier = nn.Sequential(
            nn.Linear(32, 16),
            nn.ReLU(),
            nn.Dropout(0.3),
            nn.Linear(16, 2),
        )

    def forward(self, x):
        return self.classifier(self.conv(x.unsqueeze(1)))


# --------------------------------------------------
# LOAD TRAINED MODEL AND PREPROCESSORS
# --------------------------------------------------

print("Loading compatible CNN...")

checkpoint = torch.load(
    MODEL_FILE,
    map_location="cpu",
    weights_only=False
)

features = checkpoint["input_features"]

imputer = joblib.load(IMPUTER_FILE)
scaler = joblib.load(SCALER_FILE)

device = torch.device(
    "cuda" if torch.cuda.is_available() else "cpu"
)

model = WalletCNN(len(features))
model.load_state_dict(checkpoint["model_state_dict"])
model.to(device)
model.eval()

print("CNN loaded.")
print("Expected features:", len(features))


# --------------------------------------------------
# LOAD EXTERNAL ETH TRANSFERS ONLY
# --------------------------------------------------

print("\nReading Alchemy dataset...")

chunks = []

for chunk in pd.read_csv(
    TX_FILE,
    usecols=[
        "category",
        "tx_hash",
        "from_address",
        "to_address",
        "value",
        "timestamp_unix",
    ],
    chunksize=100_000
):

    chunk["category"] = chunk["category"].astype(str).str.lower()

    chunk = chunk[chunk["category"] == "external"].copy()

    if not chunk.empty:
        chunks.append(chunk)

if not chunks:
    raise ValueError("No external ETH transfers found.")

tx = pd.concat(chunks, ignore_index=True)
del chunks

print("External transfer records:", len(tx))
print("Unique transaction hashes:", tx["tx_hash"].nunique())


# --------------------------------------------------
# CLEAN DATA
# --------------------------------------------------

for col in ["from_address", "to_address"]:
    tx[col] = (
        tx[col]
        .astype("string")
        .str.lower()
        .str.strip()
    )

    tx[col] = tx[col].replace("", pd.NA)

tx["value"] = pd.to_numeric(tx["value"], errors="coerce")
tx["timestamp_unix"] = pd.to_numeric(
    tx["timestamp_unix"], errors="coerce"
)

tx = tx.dropna(
    subset=["from_address", "to_address", "value"]
)

tx = tx[tx["value"] >= 0].copy()

# --------------------------------------------------
# PREPARE SENT AND RECEIVED TRANSACTIONS
# --------------------------------------------------

sent = tx.dropna(
    subset=["from_address"]
).copy()

received = tx.dropna(
    subset=["to_address"]
).copy()

sent = sent.rename(columns={
    "from_address": "wallet",
    "to_address": "counterparty",
})

received = received.rename(columns={
    "to_address": "wallet",
    "from_address": "counterparty",
})

# --------------------------------------------------
# AGGREGATE SENT FEATURES
# --------------------------------------------------

print("Calculating sent wallet features...")

sent_stats = sent.groupby("wallet").agg(
    sent_count=("tx_hash", "count"),
    sent_min=("value", "min"),
    sent_max=("value", "max"),
    sent_mean=("value", "mean"),
    total_sent=("value", "sum"),
    unique_sent_to=("counterparty", "nunique"),
)

# Average interval between sent transactions
sent_times = sent.dropna(
    subset=["timestamp_unix"]
).sort_values("timestamp_unix")

sent_times["interval"] = (
    sent_times.groupby("wallet")["timestamp_unix"]
    .diff() / 60.0
)

sent_intervals = sent_times.groupby("wallet")[
    "interval"
].mean()

# --------------------------------------------------
# AGGREGATE RECEIVED FEATURES
# --------------------------------------------------

print("Calculating received wallet features...")

received_stats = received.groupby("wallet").agg(
    received_count=("tx_hash", "count"),
    received_min=("value", "min"),
    received_max=("value", "max"),
    received_mean=("value", "mean"),
    total_received=("value", "sum"),
    unique_received_from=("counterparty", "nunique"),
)

# Average interval between received transactions
received_times = received.dropna(
    subset=["timestamp_unix"]
).sort_values("timestamp_unix")

received_times["interval"] = (
    received_times.groupby("wallet")["timestamp_unix"]
    .diff() / 60.0
)

received_intervals = received_times.groupby("wallet")[
    "interval"
].mean()

# --------------------------------------------------
# COMBINED WALLET TIME SPAN
# --------------------------------------------------

print("Calculating wallet activity time spans...")

events = pd.concat([
    sent[["wallet", "timestamp_unix"]],
    received[["wallet", "timestamp_unix"]],
], ignore_index=True)

events = events.dropna(subset=["timestamp_unix"])

time_stats = events.groupby("wallet").agg(
    first_time=("timestamp_unix", "min"),
    last_time=("timestamp_unix", "max"),
    event_count=("timestamp_unix", "count"),
)

time_stats["time_span"] = (
    time_stats["last_time"] - time_stats["first_time"]
) / 60.0

# Match training script: fewer than 2 timestamps -> missing
time_stats.loc[
    time_stats["event_count"] < 2,
    "time_span"
] = np.nan

# --------------------------------------------------
# COMBINE WALLET FEATURES
# --------------------------------------------------

print("Combining wallet features...")

wallets = (
    set(sent_stats.index)
    | set(received_stats.index)
)

wallet_df = pd.DataFrame(
    index=sorted(wallets)
)

wallet_df.index.name = "wallet_address"

wallet_df = wallet_df.join(sent_stats)
wallet_df = wallet_df.join(received_stats)
wallet_df = wallet_df.join(time_stats[["time_span"]])

wallet_df["Avg min between sent tnx"] = (
    sent_intervals.reindex(wallet_df.index).fillna(0)
)

wallet_df["Avg min between received tnx"] = (
    received_intervals.reindex(wallet_df.index).fillna(0)
)

wallet_df["Time Diff between first and last (Mins)"] = (
    wallet_df["time_span"]
)

wallet_df["Sent tnx"] = wallet_df["sent_count"]
wallet_df["Received Tnx"] = wallet_df["received_count"]

wallet_df["Unique Received From Addresses"] = (
    wallet_df["unique_received_from"]
)

wallet_df["Unique Sent To Addresses"] = (
    wallet_df["unique_sent_to"]
)

wallet_df["min value received"] = wallet_df["received_min"]
wallet_df["max val received"] = wallet_df["received_max"]
wallet_df["avg val received"] = wallet_df["received_mean"]

wallet_df["min val sent"] = wallet_df["sent_min"]
wallet_df["max val sent"] = wallet_df["sent_max"]
wallet_df["avg val sent"] = wallet_df["sent_mean"]

wallet_df["total Ether sent"] = wallet_df["total_sent"]
wallet_df["total ether received"] = wallet_df["total_received"]

# --------------------------------------------------
# CONTRACT FEATURES NOT AVAILABLE FROM THIS CSV
# --------------------------------------------------

# Do not invent contract information.
# The saved training imputer will handle these missing values.

wallet_df["Number of Created Contracts"] = np.nan

wallet_df["min value sent to contract"] = np.nan
wallet_df["max val sent to contract"] = np.nan
wallet_df["avg value sent to contract"] = np.nan
wallet_df["total ether sent contracts"] = np.nan

# --------------------------------------------------
# MATCH THE EXACT TRAINING FEATURE ORDER
# --------------------------------------------------

print("Preparing CNN input...")

target_X = wallet_df.reindex(columns=features)

target_X = target_X.replace(
    [np.inf, -np.inf],
    np.nan
)

target_imputed = imputer.transform(target_X)
target_scaled = scaler.transform(target_imputed)

# --------------------------------------------------
# CNN PREDICTION IN BATCHES
# --------------------------------------------------

print("Running CNN predictions...")

probability_parts = []
batch_size = 8192

with torch.no_grad():

    for start in range(0, len(target_scaled), batch_size):

        batch = target_scaled[
            start:start + batch_size
        ]

        xb = torch.tensor(
            batch,
            dtype=torch.float32,
            device=device
        )

        logits = model(xb)

        probabilities = torch.softmax(
            logits, dim=1
        )[:, 1]

        probability_parts.append(
            probabilities.cpu().numpy()
        )

        print(
            f"Scored {min(start + batch_size, len(target_scaled))}"
            f" / {len(target_scaled)} wallets"
        )

target_probs = np.concatenate(probability_parts)

# --------------------------------------------------
# SAVE PREDICTIONS
# --------------------------------------------------

wallet_df["cnn_fraud_score"] = np.round(
    target_probs, 4
)

wallet_df["cnn_prediction"] = np.where(
    target_probs >= 0.8,
    "Fraud",
    "Not Fraud"
)

wallet_df.reset_index().to_csv(
    OUTPUT_FILE,
    index=False
)

# --------------------------------------------------
# SUMMARY
# --------------------------------------------------

print("\n========== ALCHEMY CNN RESULTS ==========")

print("Wallets scored:", len(wallet_df))

print(
    wallet_df["cnn_prediction"].value_counts()
)

print("\nRisk score summary:")
print(wallet_df["cnn_fraud_score"].describe())

print("\nSaved predictions to:")
print(OUTPUT_FILE)

print(
    "\nIMPORTANT: These are provisional model scores, "
    "not verified fraud labels."
)
