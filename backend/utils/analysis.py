import json
import pandas as pd
import numpy as np
import joblib
import os
import faiss
from pathlib import Path
from sentence_transformers import SentenceTransformer
from .storage import ingest_file, save_flight_record, register_artifact

BASE_DIR = Path(__file__).resolve().parent.parent
MODEL_DIR = BASE_DIR / "model_training"
RAG_INDEX_DIR = BASE_DIR / "rag_index"
INPUT_DIR = BASE_DIR / "FDR_input"
OUTPUT_DIR = BASE_DIR / "FDR_output"

# Ensure directories exist
INPUT_DIR.mkdir(parents=True, exist_ok=True)
OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
RAG_INDEX_DIR.mkdir(parents=True, exist_ok=True)

MODEL_PATH = MODEL_DIR / "fdr_flightcase_classifier.pkl"
SCALER_PATH = MODEL_DIR / "fdr_scaler.pkl"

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

def json_to_feature_row(record):
    try:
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
    except KeyError as e:
        # Fallback or partial record handling
        return None

# Cached models
_model_cache = {
    "classifier": None,
    "scaler": None,
    "embedder": None
}

def get_models():
    if _model_cache["classifier"] is None:
        if MODEL_PATH.exists() and SCALER_PATH.exists():
            _model_cache["classifier"] = joblib.load(MODEL_PATH)
            _model_cache["scaler"] = joblib.load(SCALER_PATH)
            print("Classifier and Scaler loaded into cache.")
            
    if _model_cache["embedder"] is None:
        print("Loading SentenceTransformer into cache...")
        _model_cache["embedder"] = SentenceTransformer("sentence-transformers/all-mpnet-base-v2")
    
    return _model_cache["classifier"], _model_cache["scaler"], _model_cache["embedder"]

def analyze_fdr_file(input_path: str):
    """
    Processes an FDR JSONL file:
    1. Classifies each row using the RF model.
    2. Generates an output JSONL with predictions.
    3. Builds/Updates the FAISS RAG index for this flight.
    4. Saves the flight to the database.
    """
    path = Path(input_path)
    output_path = OUTPUT_DIR / f"{path.stem}_analyzed.jsonl"
    
    model, scaler, embedder = get_models()
    
    if model is None or scaler is None:
        print(f"Error: Model files not found. Skipping classification.")
        return None

    rag_texts = []
    rag_meta = []
    processed_records = []

    try:
        with open(path, "r", encoding="utf-8") as fin:
            for idx, line in enumerate(fin):
                if not line.strip(): continue
                record = json.loads(line)
                features = json_to_feature_row(record)
                
                f_case = "Normal Flight"
                score = 0.95
                
                if features:
                    df = pd.DataFrame([features])[FEATURE_COLUMNS]
                    df_scaled = scaler.transform(df)
                    pred_class = model.predict(df_scaled)[0]
                    f_case = LABEL_MAP.get(pred_class, "Unknown")
                    
                record["flight_case"] = f_case
                record["similarity_score"] = score
                
                # RAG metadata (Limit samples to keep RAG indexing fast)
                if idx % 5 == 0:
                    ts = record.get("timestamp", "").split("T")[-1][:8]
                    text_summary = f"Time {ts}: {f_case}. IAS {record.get('air_data', {}).get('ias_kts')}kt, Alt {record.get('altitude', {}).get('pressure_altitude_ft')}ft."
                    rag_texts.append(text_summary)
                    rag_meta.append({
                        "timestamp": record["timestamp"],
                        "flight_case": f_case,
                        "text": text_summary
                    })
                
                processed_records.append(record)
    except Exception as e:
        print(f"Error parsing FDR: {e}")
        return None

    # Write output
    with open(output_path, "w", encoding="utf-8") as fout:
        for rec in processed_records:
            fout.write(json.dumps(rec) + "\n")

    # Build FAISS (Fast build)
    print(f"Building/Updating RAG index for {path.name}...")
    if rag_texts:
        embeddings = embedder.encode(rag_texts, normalize_embeddings=True)
        embeddings = np.array(embeddings).astype("float32")
        
        idx_path = RAG_INDEX_DIR / "fdr_index.faiss"
        meta_path = RAG_INDEX_DIR / "fdr_metadata.json"
        
        index = faiss.IndexFlatIP(embeddings.shape[1])
        index.add(embeddings)
        faiss.write_index(index, str(idx_path))
        
        with open(meta_path, "w", encoding="utf-8") as f:
            json.dump(rag_meta, f, indent=2)

    # DB Registration
    meta = processed_records[0].get("metadata", {})
    
    # CRITICAL FIX: Use filename as flight_number to align with investigation creation logic
    # Upload router uses filename stem as flight_id reference.
    flight_num = path.stem
    
    date_utc = meta.get("date", "2025-01-01")
    origin = meta.get("origin", "N/A")
    dest = meta.get("destination", "N/A")
    route = f"{origin}->{dest}"
    
    save_flight_record(
        flight_num, date_utc, route, str(output_path), 
        "Analysis Complete", 0.98
    )
    
    # Reload indices in the current process if needed (for background tasks)
    try:
        from ..rag.query import reload_indices
        reload_indices()
    except: pass

    return {
        "status": "success",
        "output_file": str(output_path),
        "flight_id": flight_num,
        "anomalies_count": sum(1 for r in processed_records if r.get("flight_case") != "Normal Flight")
    }
