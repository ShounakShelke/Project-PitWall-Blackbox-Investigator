import pandas as pd
import numpy as np
import joblib
import json
import os
from pathlib import Path
from datetime import datetime

from sklearn.model_selection import train_test_split, cross_val_score
from sklearn.preprocessing import StandardScaler
from sklearn.ensemble import RandomForestClassifier, GradientBoostingClassifier
from sklearn.metrics import classification_report, confusion_matrix, accuracy_score
import warnings
import sqlite3
import hashlib
warnings.filterwarnings('ignore')

# ==============================================================================
# CONFIG
# ==============================================================================
BASE_DIR = Path(__file__).resolve().parent.parent
MODEL_DIR = BASE_DIR / "model_training"
HISTORICAL_DIR = BASE_DIR / "historical"

# Existing files
ORIGINAL_CSV = MODEL_DIR / "B787_synthetic_fdr_2000_rows (1).csv"
EXISTING_MODEL = MODEL_DIR / "fdr_flightcase_classifier.pkl"
EXISTING_SCALER = MODEL_DIR / "fdr_scaler.pkl"

# Output files
FINETUNED_MODEL = MODEL_DIR / "fdr_flightcase_classifier_finetuned.pkl"
FINETUNED_SCALER = MODEL_DIR / "fdr_scaler_finetuned.pkl"
TRAINING_LOG = MODEL_DIR / "finetune_log.json"

RANDOM_STATE = 42

# Feature columns must match original training
FEATURE_COLUMNS = [
    "timestamp_epoch",
    "pressure_altitude_ft",
    "radio_altitude_ft",
    "ias_kts",
    "tas_kts",
    "groundspeed_kts",
    "mach",
    "vertical_speed_fpm",
    "pitch_deg",
    "roll_deg",
    "heading_deg",
    "vertical_g",
    "flaps_deg",
    "engine1_n1_pct",
    "engine2_n1_pct",
    "engine1_egt_c",
    "engine2_egt_c",
    "fuel_total_kg",
    "autopilot_cmd"
]

# Flight case label mapping (from existing training)
LABEL_MAP = {
    "Normal Flight": 0,
    "Normal": 0,
    "Engine Failure": 1,
    "Stall Scenario": 2,
    "Unreliable Airspeed": 3,
    "Autopilot Anomaly": 4,
    "Descent / Approach Issue": 5
}

# Add utils directory to path for imports
import sys
sys.path.append(str(BASE_DIR))
from utils.storage import register_artifact, ingest_file as register_raw_file


def parse_jsonl_to_features(jsonl_path: Path) -> list:
    """Parse a JSONL file and extract features for training."""
    records = []
    
    try:
        with open(jsonl_path, 'r', encoding='utf-8') as f:
            for line in f:
                if not line.strip():
                    continue
                    
                try:
                    record = json.loads(line)
                    
                    # Extract the flight case label
                    flight_case = record.get("flight_case", "Normal")
                    if flight_case not in LABEL_MAP:
                        flight_case = "Normal"
                    
                    # Build feature row
                    feature_row = {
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
                        "autopilot_cmd": 1 if record["systems"]["autopilot_mode"] != "OFF" else 0,
                        "flight_case": LABEL_MAP[flight_case]
                    }
                    records.append(feature_row)
                    
                except (KeyError, json.JSONDecodeError) as e:
                    continue
                    
    except Exception as e:
        print(f"Error reading {jsonl_path.name}: {e}")
        
    return records


def load_historical_data() -> pd.DataFrame:
    """Load and parse all historical flight data."""
    print("\nLoading historical flight data...")
    
    all_records = []
    jsonl_files = list(HISTORICAL_DIR.glob("*.jsonl"))
    
    print(f"   Found {len(jsonl_files)} historical flight files")
    
    for jsonl_path in jsonl_files:
        records = parse_jsonl_to_features(jsonl_path)
        if records:
            all_records.extend(records)
            print(f"{jsonl_path.name}: {len(records)} records")
    
    if all_records:
        df = pd.DataFrame(all_records)
        print(f"\n   Total historical records loaded: {len(df)}")
        return df
    else:
        print("   No historical records found")
        return pd.DataFrame()


def main():
    print("=" * 60)
    print("ENHANCED FINETUNING - FDR Flight Case Classifier")
    print("=" * 60)
    print(f"Date: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    
    # =========================================================================
    # 1. Load original training data
    # =========================================================================
    print("\nLoading original training data...")
    original_df = pd.read_csv(ORIGINAL_CSV)
    print(f"   Original dataset shape: {original_df.shape}")
    
    # =========================================================================
    # 2. Load historical data
    # =========================================================================
    historical_df = load_historical_data()
    
    # =========================================================================
    # 3. Combine datasets
    # =========================================================================
    if not historical_df.empty:
        # Align columns
        historical_df = historical_df[FEATURE_COLUMNS + ["flight_case"]]
        combined_df = pd.concat([original_df, historical_df], ignore_index=True)
        print(f"\nCombined dataset shape: {combined_df.shape}")
    else:
        combined_df = original_df
        print("\nNo historical data - using original data only")
    
    # =========================================================================
    # 4. Prepare features and labels
    # =========================================================================
    X = combined_df[FEATURE_COLUMNS]
    y = combined_df["flight_case"]
    
    print(f"\nClass distribution:")
    for label, count in y.value_counts().sort_index().items():
        print(f"   Class {label}: {count} samples")
    
    # =========================================================================
    # 5. Split data
    # =========================================================================
    X_train, X_test, y_train, y_test = train_test_split(
        X, y,
        test_size=0.2,
        stratify=y,
        random_state=RANDOM_STATE
    )
    
    print(f"\nTrain/Test split:")
    print(f"   Training samples: {len(X_train)}")
    print(f"   Testing samples: {len(X_test)}")
    
    # =========================================================================
    # 6. Scale features
    # =========================================================================
    print("\nScaling features...")
    scaler = StandardScaler()
    X_train_scaled = scaler.fit_transform(X_train)
    X_test_scaled = scaler.transform(X_test)
    
    # =========================================================================
    # 7. Train finetuned model with improved hyperparameters
    # =========================================================================
    print("\nTraining finetuned Random Forest model...")
    print("   Hyperparameters:")
    print("   - n_estimators: 500 (up from 300)")
    print("   - max_depth: 25 (up from 18)")
    print("   - min_samples_split: 3 (down from 5)")
    print("   - min_samples_leaf: 2 (down from 3)")
    print("   - class_weight: balanced_subsample")
    
    model = RandomForestClassifier(
        n_estimators=500,
        max_depth=25,
        min_samples_split=3,
        min_samples_leaf=2,
        class_weight="balanced_subsample",
        random_state=RANDOM_STATE,
        n_jobs=-1,
        verbose=0
    )
    
    model.fit(X_train_scaled, y_train)
    
    # =========================================================================
    # 8. Evaluate model
    # =========================================================================
    print("\nModel Evaluation:")
    
    y_pred = model.predict(X_test_scaled)
    accuracy = accuracy_score(y_test, y_pred)
    
    print(f"\n   Accuracy: {accuracy:.4f} ({accuracy*100:.2f}%)")
    
    print("\n   Classification Report:")
    print(classification_report(y_test, y_pred))
    
    print("   Confusion Matrix:")
    print(confusion_matrix(y_test, y_pred))
    
    # Cross-validation
    print("\nCross-validation (5-fold)...")
    cv_scores = cross_val_score(model, X_train_scaled, y_train, cv=5, n_jobs=-1)
    print(f"   CV scores: {cv_scores}")
    print(f"   Mean CV score: {cv_scores.mean():.4f} (+/- {cv_scores.std()*2:.4f})")
    
    # =========================================================================
    # 9. Feature importance
    # =========================================================================
    print("\nTop 10 Feature Importances:")
    feature_importance = pd.DataFrame({
        "feature": FEATURE_COLUMNS,
        "importance": model.feature_importances_
    }).sort_values("importance", ascending=False)
    
    for i, row in feature_importance.head(10).iterrows():
        print(f"   {row['feature']}: {row['importance']:.4f}")
    
    # =========================================================================
    # 10. Save finetuned model
    # =========================================================================
    print("\nSaving finetuned model...")
    joblib.dump(model, FINETUNED_MODEL)
    joblib.dump(scaler, FINETUNED_SCALER)
    
    # Also update the main model files
    joblib.dump(model, EXISTING_MODEL)
    joblib.dump(scaler, EXISTING_SCALER)
    
    print(f"Finetuned model: {FINETUNED_MODEL.name}")
    print(f"Finetuned scaler: {FINETUNED_SCALER.name}")
    print(f"Main model updated: {EXISTING_MODEL.name}")
    
    # =========================================================================
    # 11. Save training log
    # =========================================================================
    training_log = {
        "date": datetime.now().isoformat(),
        "original_samples": len(original_df),
        "historical_samples": len(historical_df) if not historical_df.empty else 0,
        "total_samples": len(combined_df),
        "train_samples": len(X_train),
        "test_samples": len(X_test),
        "accuracy": float(accuracy),
        "cv_mean": float(cv_scores.mean()),
        "cv_std": float(cv_scores.std()),
        "hyperparameters": {
            "n_estimators": 500,
            "max_depth": 25,
            "min_samples_split": 3,
            "min_samples_leaf": 2,
            "class_weight": "balanced_subsample"
        }
    }
    
    with open(TRAINING_LOG, 'w') as f:
        json.dump(training_log, f, indent=2)
    
    print(f"Training log: {TRAINING_LOG.name}")

    # =========================================================================
    # 12. Register with SQLite
    # =========================================================================
    print("\nRegistering artifacts in SQLite...")
    
    # 1. Register Models
    register_artifact("fdr_classifier", "pkl", EXISTING_MODEL, "permanent", "Main Random Forest classifier")
    register_artifact("fdr_scaler", "pkl", EXISTING_SCALER, "permanent", "StandardScaler for FDR features")
    
    # 2. Register Training Data
    # Save combined data for record
    combined_path = MODEL_DIR / "combined_training_data.csv"
    combined_df.to_csv(combined_path, index=False)
    register_artifact("combined_training_data", "csv", combined_path, "permanent", "Augmented dataset used for finetuning")
    
    # 3. Register Description (JSONL)
    desc_jsonl = MODEL_DIR / "model_description.jsonl"
    with open(desc_jsonl, "w") as f:
        f.write(json.dumps(training_log) + "\n")
    register_raw_file(desc_jsonl, is_temporary=False)

    print("SQLite registration complete.")

    print("\n" + "=" * 60)
    print("FINETUNING COMPLETE")
    print("=" * 60)
    
    return model, scaler, accuracy


if __name__ == "__main__":
    model, scaler, accuracy = main()
