
import argparse
import os
import csv
import json
import time
import tempfile
from pathlib import Path
from datetime import datetime, timezone

from dotenv import load_dotenv
from web3 import Web3

# --------------------------------------------------
# CONFIGURATION
# --------------------------------------------------

PROJECT_DIR = Path(__file__).resolve().parent
load_dotenv(PROJECT_DIR / ".env")

API_KEY = os.getenv("ALCHEMY_API_KEY")

if not API_KEY:
    raise RuntimeError("ALCHEMY_API_KEY not found in .env")

w3 = Web3(
    Web3.HTTPProvider(
        f"https://eth-mainnet.g.alchemy.com/v2/{API_KEY}",
        request_kwargs={"timeout": 60}
    )
)

if not w3.is_connected():
    raise RuntimeError("Could not connect to Alchemy")

BLOCK_COUNT = 100_000
CHUNK_SIZE = 100
CATEGORIES = ["external", "internal", "erc20"]

DATA_DIR = PROJECT_DIR / "data"
DATA_DIR.mkdir(exist_ok=True)

OUTPUT_FILE = DATA_DIR / "alchemy_transactions.csv"
PROGRESS_FILE = DATA_DIR / "alchemy_collection_progress.json"

FIELDS = [
    "block_number",
    "timestamp_unix",
    "datetime_utc",
    "tx_hash",
    "unique_id",
    "from_address",
    "to_address",
    "asset",
    "category",
    "value",
    "raw_contract_value",
    "contract_address",
    "token_decimals",
]


# --------------------------------------------------
# ALCHEMY API WITH RETRIES AND PAGINATION
# --------------------------------------------------

def get_transfers(category, start_block, end_block):

    params = {
        "fromBlock": hex(start_block),
        "toBlock": hex(end_block),
        "category": [category],
        "withMetadata": True,
        "excludeZeroValue": False,
        "maxCount": hex(1000),
    }

    transfers = []

    while True:

        for attempt in range(4):
            try:
                response = w3.provider.make_request(
                    "alchemy_getAssetTransfers",
                    [params]
                )

                if "error" in response:
                    raise RuntimeError(response["error"])

                result = response.get("result", {})
                break

            except Exception:
                if attempt == 3:
                    raise

                wait = 2 ** (attempt + 1)
                print(f"Request failed. Retrying in {wait}s...")
                time.sleep(wait)

        transfers.extend(result.get("transfers", []))

        page_key = result.get("pageKey")

        if not page_key:
            break

        params["pageKey"] = page_key

    return transfers


# --------------------------------------------------
# SAVE TRANSFER RECORDS
# --------------------------------------------------

def save_transfers(writer, transfers):

    for transfer in transfers:

        metadata = transfer.get("metadata") or {}
        raw = transfer.get("rawContract") or {}

        timestamp = metadata.get("blockTimestamp")
        timestamp_unix = None
        datetime_utc = None

        if timestamp:
            dt = datetime.fromisoformat(
                timestamp.replace("Z", "+00:00")
            )

            timestamp_unix = int(dt.timestamp())
            datetime_utc = dt.astimezone(
                timezone.utc
            ).isoformat()

        writer.writerow({
            "block_number": int(transfer["blockNum"], 16),
            "timestamp_unix": timestamp_unix,
            "datetime_utc": datetime_utc,
            "tx_hash": transfer.get("hash"),
            "unique_id": transfer.get("uniqueId"),
            "from_address": transfer.get("from"),
            "to_address": transfer.get("to"),
            "asset": transfer.get("asset"),
            "category": transfer.get("category"),
            "value": transfer.get("value"),
            "raw_contract_value": raw.get("value"),
            "contract_address": raw.get("address"),
            "token_decimals": raw.get("decimal"),
        })


# --------------------------------------------------
# PROGRESS MANAGEMENT
# --------------------------------------------------

def write_progress(progress):

    temp_file = PROGRESS_FILE.with_suffix(".tmp")

    with open(temp_file, "w", encoding="utf-8") as f:
        json.dump(progress, f, indent=4)

    os.replace(temp_file, PROGRESS_FILE)


def initialize_collection(block_count=BLOCK_COUNT):

    latest = w3.eth.block_number
    first = max(0, latest - block_count + 1)

    # Refuse to overwrite an existing collection.
    if OUTPUT_FILE.exists() or PROGRESS_FILE.exists():

        if not OUTPUT_FILE.exists() or not PROGRESS_FILE.exists():
            raise RuntimeError(
                "CSV and progress file do not match. "
                "Do not delete either file; inspect them first."
            )

        with open(PROGRESS_FILE, encoding="utf-8") as f:
            progress = json.load(f)

        if (
            progress["first_block"] != first
            or progress["latest_block"] != latest
        ):
            print("Resuming the previously saved block range.")
            print(
                progress["first_block"],
                "to",
                progress["latest_block"]
            )

        return progress

    # Create a new CSV with its header.
    with open(
        OUTPUT_FILE, "w", newline="", encoding="utf-8"
    ) as f:
        writer = csv.DictWriter(f, fieldnames=FIELDS)
        writer.writeheader()
        f.flush()
        os.fsync(f.fileno())
        committed_bytes = f.tell()

    progress = {
        "first_block": first,
        "latest_block": latest,
        "last_completed_block": first - 1,
        "committed_bytes": committed_bytes,
        "total_records": 0,
    }

    write_progress(progress)
    return progress


# --------------------------------------------------
# MAIN COLLECTION
# --------------------------------------------------

def main(block_count=BLOCK_COUNT):

    progress = initialize_collection(block_count)

    first = progress["first_block"]
    latest = progress["latest_block"]
    start_from = progress["last_completed_block"] + 1

    # Remove any uncommitted CSV bytes from an interrupted run.
    with open(OUTPUT_FILE, "r+b") as f:
        f.truncate(progress["committed_bytes"])

    print("\nConnected to Ethereum Mainnet")
    print("Collection range:", first, "to", latest)
    print("Starting from:", start_from)

    if start_from > latest:
        print("Collection is already complete.")
        return

    for start in range(start_from, latest + 1, CHUNK_SIZE):

        end = min(start + CHUNK_SIZE - 1, latest)

        print(f"\nFetching blocks {start} to {end}")

        # Each chunk is staged separately. It is not
        # committed to the main CSV until all categories finish.
        temp_path = None
        chunk_records = 0

        try:
            with tempfile.NamedTemporaryFile(
                mode="w",
                newline="",
                encoding="utf-8",
                suffix=".csv",
                dir=DATA_DIR,
                delete=False
            ) as temp_file:

                temp_path = Path(temp_file.name)

                writer = csv.DictWriter(
                    temp_file,
                    fieldnames=FIELDS
                )

                for category in CATEGORIES:

                    print("  Fetching:", category)

                    transfers = get_transfers(
                        category, start, end
                    )

                    save_transfers(writer, transfers)

                    chunk_records += len(transfers)

                    print(
                        f"  {category}: {len(transfers)} records"
                    )

                temp_file.flush()
                os.fsync(temp_file.fileno())

            # Commit the complete chunk to the main CSV.
            with open(OUTPUT_FILE, "ab") as output:
                with open(temp_path, "rb") as source:
                    while True:
                        data = source.read(1024 * 1024)
                        if not data:
                            break
                        output.write(data)

                output.flush()
                os.fsync(output.fileno())
                committed_bytes = output.tell()

            # Update progress only after the CSV commit.
            progress["last_completed_block"] = end
            progress["committed_bytes"] = committed_bytes
            progress["total_records"] += chunk_records

            write_progress(progress)

            print(
                f"Completed through block {end} | "
                f"Chunk records: {chunk_records} | "
                f"Total: {progress['total_records']}"
            )

        except Exception as error:

            print("\nCollection interrupted:", error)
            print("Completed chunks have been saved.")
            print("Run this script again to resume.")
            return

        finally:
            if temp_path and temp_path.exists():
                temp_path.unlink()

        time.sleep(0.1)

    print("\nCollection completed successfully!")
    print("Total transfer records:", progress["total_records"])
    print("CSV saved at:", OUTPUT_FILE)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Collect Ethereum transfer history from Alchemy.")
    parser.add_argument("--blocks", type=int, default=BLOCK_COUNT, help="Number of recent blocks to collect (default: 100000)")
    args = parser.parse_args()
    main(block_count=max(1, args.blocks))
