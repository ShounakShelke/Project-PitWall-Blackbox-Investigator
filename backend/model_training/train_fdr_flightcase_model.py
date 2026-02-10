# ============================================================
# Flight Data Recorder (FDR) Flight Case Classification Model
# Aircraft class: Boeing 787 / Transport Category
# Purpose: Automated flight-state classification (0–5)
# ============================================================

import pandas as pd
import numpy as np
import joblib

from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import classification_report, confusion_matrix

# -----------------------------
# CONFIG
# -----------------------------
DATA_FILE = r"model_training\B787_synthetic_fdr_2000_rows (1).csv"
MODEL_FILE = r"model_training\fdr_flightcase_classifier.pkl"
SCALER_FILE = r"model_training\fdr_scaler.pkl"
RANDOM_STATE = 56

# -----------------------------
# 1. LOAD DATA
# -----------------------------
print("[INFO] Loading FDR dataset...")
df = pd.read_csv(DATA_FILE)

# -----------------------------
# 2. BASIC VALIDATION
# -----------------------------
required_columns = [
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
    "autopilot_cmd",
    "flight_case"
]

missing = set(required_columns) - set(df.columns)
if missing:
    raise ValueError(f"Missing required columns: {missing}")

print("[INFO] Dataset shape:", df.shape)

# -----------------------------
# 3. SPLIT FEATURES / LABEL
# -----------------------------
X = df.drop(columns=["flight_case"])
y = df["flight_case"]

# -----------------------------
# 4. FEATURE SCALING
# -----------------------------
# Aviation data MUST be normalized to avoid bias
print("[INFO] Scaling features...")
scaler = StandardScaler()
X_scaled = scaler.fit_transform(X)

# -----------------------------
# 5. TRAIN / TEST SPLIT
# -----------------------------
X_train, X_test, y_train, y_test = train_test_split(
    X_scaled,
    y,
    test_size=0.3,
    stratify=y,
    random_state=RANDOM_STATE
)

print("[INFO] Training samples:", X_train.shape[0])
print("[INFO] Testing samples:", X_test.shape[0])

# -----------------------------
# 6. MODEL DEFINITION
# -----------------------------
print("[INFO] Training Random Forest model...")

model = RandomForestClassifier(
    n_estimators=300,
    max_depth=18,
    min_samples_split=5,
    min_samples_leaf=3,
    class_weight="balanced",
    random_state=RANDOM_STATE,
    n_jobs=-1
)

# -----------------------------
# 7. TRAIN MODEL
# -----------------------------
model.fit(X_train, y_train)

# -----------------------------
# 8. EVALUATION
# -----------------------------
print("\n[INFO] Model Evaluation\n")

y_pred = model.predict(X_test)

print("Classification Report:")
print(classification_report(y_test, y_pred))

print("Confusion Matrix:")
print(confusion_matrix(y_test, y_pred))

# -----------------------------
# 9. FEATURE IMPORTANCE (VERY IMPORTANT FOR VIVA)
# -----------------------------
feature_importance = pd.DataFrame({
    "feature": X.columns,
    "importance": model.feature_importances_
}).sort_values(by="importance", ascending=False)

print("\nTop 10 Most Important Features:")
print(feature_importance.head(10))

# -----------------------------
# 10. SAVE MODEL + SCALER
# -----------------------------
print("\n[INFO] Saving model and scaler...")

joblib.dump(model, MODEL_FILE)
joblib.dump(scaler, SCALER_FILE)

print("[SUCCESS] Training complete.")
print(f"Model saved to: {MODEL_FILE}")
print(f"Scaler saved to: {SCALER_FILE}")
