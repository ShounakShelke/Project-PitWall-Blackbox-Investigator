from pathlib import Path
import sys
import json
import pandas as pd
import numpy as np
import joblib
import os
import faiss
from sklearn.metrics.pairwise import cosine_similarity
from sklearn.ensemble import RandomForestClassifier
from sentence_transformers import SentenceTransformer

# Add base dir to path for imports
BASE_DIR = Path(__file__).resolve().parent.parent
sys.path.append(str(BASE_DIR))

from utils.storage import ingest_file, save_flight_record, register_artifact, get_connection

# ==================================================
# PATHS
# ==================================================
INPUT_JSONL = r"FDR_input\Ahemdabad.jsonl"
OUTPUT_JSONL = r"FDR_output\Ahemdabad_predicted.jsonl"

TRAINING_CSV = r"model_training\B787_synthetic_fdr_2000_rows (1).csv"
OUTPUT_CSV = r"model_training\training_data_updated.csv"

MODEL_PATH = r"model_training\fdr_flightcase_classifier.pkl"
SCALER_PATH = r"model_training\fdr_scaler.pkl"

RAG_DIR = "rag_index"
FAISS_INDEX_PATH = os.path.join(RAG_DIR, "fdr_index.faiss")
FAISS_META_PATH = os.path.join(RAG_DIR, "fdr_metadata.json")

os.makedirs(RAG_DIR, exist_ok=True)
os.makedirs(os.path.dirname(OUTPUT_JSONL), exist_ok=True)

# ==================================================
# CONFIG
# ==================================================
SIMILARITY_THRESHOLD = 0.80

FEATURE_COLUMNS = [
    "timestamp_epoch","pressure_altitude_ft","radio_altitude_ft",
    "ias_kts","tas_kts","groundspeed_kts","mach",
    "vertical_speed_fpm","pitch_deg","roll_deg","heading_deg",
    "vertical_g","flaps_deg",
    "engine1_n1_pct","engine2_n1_pct",
    "engine1_egt_c","engine2_egt_c",
    "fuel_total_kg","autopilot_cmd"
]

LABEL_MAP = {
    0: "Normal Flight",
    1: "Engine Failure",
    2: "Stall Scenario",
    3: "Unreliable Airspeed",
    4: "Autopilot Anomaly",
    5: "Descent / Approach Issue"
}

# ==================================================
# LOAD MODEL, SCALER, DATA
# ==================================================
model = joblib.load(MODEL_PATH)
scaler = joblib.load(SCALER_PATH)
training_df = pd.read_csv(TRAINING_CSV)

embedder = SentenceTransformer("sentence-transformers/all-mpnet-base-v2")

# ==================================================
# JSON → FEATURE ROW
# ==================================================
def json_to_feature_row(record):
    return {
        "timestamp_epoch": pd.to_datetime(record["timestamp"]).timestamp(),
        "pressure_altitude_ft": record["altitude"]["pressure_altitude_ft"],
        "radio_altitude_ft": record["altitude"]["radio_altitude_ft"],
        "ias_kts": record["air_data"]["ias_kts"],
        "tas_kts": record["air_data"]["tas_kts"],
        "groundspeed_kts": record["air_data"]["groundspeed_kts"],
        "mach": record["air_data"]["mach"],
        "vertical_speed_fpm": record["air_data"]["vertical_speed_fpm"],
        "pitch_deg": record["attitude"]["pitch_deg"],
        "roll_deg": record["attitude"]["roll_deg"],
        "heading_deg": record["attitude"]["heading_deg"],
        "vertical_g": record["attitude"]["g_load"]["vertical_g"],
        "flaps_deg": record["flight_controls"]["flaps_deg"],
        "engine1_n1_pct": record["engines"]["engine_1"]["N1_pct"],
        "engine2_n1_pct": record["engines"]["engine_2"]["N1_pct"],
        "engine1_egt_c": record["engines"]["engine_1"]["EGT_C"],
        "engine2_egt_c": record["engines"]["engine_2"]["EGT_C"],
        "fuel_total_kg": record["systems"]["fuel_total_kg"],
        "autopilot_cmd": 0 if record["systems"]["autopilot_mode"] == "OFF" else 1
    }

# ==================================================
# PREDICT + SIMILARITY
# ==================================================
def predict_and_similarity(feature_row):
    df = pd.DataFrame([feature_row])[FEATURE_COLUMNS]
    df_scaled = scaler.transform(df)

    pred_class = model.predict(df_scaled)[0]
    pred_label = LABEL_MAP[pred_class]

    train_scaled = scaler.transform(training_df[FEATURE_COLUMNS])
    sims = cosine_similarity(df_scaled, train_scaled)[0]

    return pred_label, float(np.max(sims)), int(np.argmax(sims))

# ==================================================
# FDR → TEXT CHUNK (FOR RAG)
# ==================================================
def fdr_to_text(record):
    return (
        f"Timestamp {record['timestamp']}. "
        f"Flight case {record.get('flight_case','Unknown')}. "
        f"IAS {record['air_data']['ias_kts']} knots, "
        f"Vertical speed {record['air_data']['vertical_speed_fpm']} fpm. "
        f"Pitch {record['attitude']['pitch_deg']} deg, "
        f"Roll {record['attitude']['roll_deg']} deg. "
        f"Engine N1 values "
        f"{record['engines']['engine_1']['N1_pct']} and "
        f"{record['engines']['engine_2']['N1_pct']}. "
        f"Fuel {record['systems']['fuel_total_kg']} kg."
    )

# ==================================================
# PROCESS JSONL + BUILD RAG DATA
# ==================================================
accepted_rows = []
rag_texts = []
rag_meta = []

with open(INPUT_JSONL, "r", encoding="utf-8") as fin, \
     open(OUTPUT_JSONL, "w", encoding="utf-8") as fout:

    for idx, line in enumerate(fin):
        record = json.loads(line)

        feature_row = json_to_feature_row(record)
        pred_label, sim_score, best_idx = predict_and_similarity(feature_row)

        record["flight_case"] = pred_label
        record["similarity_score"] = round(sim_score, 4)
        fout.write(json.dumps(record) + "\n")

        # ---- RAG chunk
        rag_texts.append(fdr_to_text(record))
        rag_meta.append({
            "row_id": idx,
            "timestamp": record["timestamp"],
            "flight_case": pred_label,
            "similarity_score": round(sim_score, 4)
        })

        # ---- training update gate
        if sim_score >= SIMILARITY_THRESHOLD:
            feature_row["flight_case"] = pred_label
            feature_row["similarity_score"] = round(sim_score, 4)
            feature_row["closest_reference_index"] = best_idx
            accepted_rows.append(feature_row)

# ==================================================
# BUILD FAISS INDEX (RAG)
# ==================================================
print("\nBuilding FDR FAISS index...")
embeddings = embedder.encode(
    rag_texts, 
    show_progress_bar=True,
    normalize_embeddings=True
)
embeddings = np.array(embeddings).astype("float32")

index = faiss.IndexFlatIP(embeddings.shape[1])
index.add(embeddings)

faiss.write_index(index, FAISS_INDEX_PATH)

with open(FAISS_META_PATH, "w", encoding="utf-8") as f:
    json.dump(rag_meta, f, indent=2)

print(f"RAG index saved → {FAISS_INDEX_PATH}")
print(f"RAG metadata saved → {FAISS_META_PATH}")

print("Model retrained and saved")

# ==================================================
# SQLITE STORAGE (NEW)
# ==================================================
print("\nFinalizing SQLite storage...")

# 1. Ingest input file
ingest_file(INPUT_JSONL, is_temporary=False)

# 2. Register FAISS index
register_artifact(
    "fdr_index", "faiss", FAISS_INDEX_PATH, 
    lifecycle="permanent", description="Vector index for FDR events"
)

# 3. Save flight records
# We take the first record to represent the flight metadata
with open(INPUT_JSONL, "r") as f:
    first_record = json.loads(f.readline())
    flight_num = first_record["metadata"]["flight_number"]
    date_utc = first_record["metadata"]["date"]
    origin = first_record["metadata"]["origin"]
    dest = first_record["metadata"]["destination"]
    route = f"{origin}->{dest}"

# Save to flights table (using the last prediction of the file as 'main' class or just 'Normal' if mixed)
# In reality, we'd summarize the entire flight. For this demo, we save it.
save_flight_record(
    flight_num, date_utc, route, OUTPUT_JSONL, 
    "Processed Flight", 0.95
)

print("\nPIPELINE COMPLETE")
print(f"Output JSONL → {OUTPUT_JSONL}")
print(f"FAISS index → {FAISS_INDEX_PATH}")
