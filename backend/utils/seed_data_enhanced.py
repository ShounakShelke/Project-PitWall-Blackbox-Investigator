import os
import sys
import sqlite3
import uuid
import json
from pathlib import Path
from datetime import datetime

# Add the project root to sys.path to allow imports from backend
BASE_DIR = Path(__file__).resolve().parent.parent.parent
sys.path.append(str(BASE_DIR))

from backend.utils.db_init import init_db
from backend.utils.storage import ingest_file, save_flight_record, register_artifact

def seed_data():
    print("Starting Enhanced Data Seeding...")
    conn = init_db()
    
    # 1. Ingest Manuals
    manual_path = BASE_DIR / "data" / "B787-IRM-Manual.pdf"
    if not manual_path.exists():
        # Fallback to backend/data if root/data is missing it
        manual_path = BASE_DIR / "backend" / "data" / "manuals" / "B787-IRM-Manual.pdf"

    if manual_path.exists():
        print(f"Ingesting manual: {manual_path.name}")
        manual_id = ingest_file(str(manual_path), uploaded_by="authority", is_temporary=False)
    else:
        print(f"Warning: B787 manual not found at {manual_path}. Skipping ingestion.")
    
    # 2. Add a Flight Record
    print("Adding Flight Records...")
    # Update path to backend/FDR_input
    fdr_path = BASE_DIR / "backend" / "FDR_input" / "Ahemdabad.jsonl"
    if fdr_path.exists():
        save_flight_record(
            flight_number="AI-402",
            date_utc="2025-06-15",
            route="DEL -> BOM",
            raw_json_path=str(fdr_path),
            classification="Engine Failure",
            confidence=0.92
        )
    else:
        print(f"Warning: FDR data not found at {fdr_path}. Skipping flight record.")
    
    # 3. Add an Investigation
    print("Creating Investigation Case...")
    inv_id = f"inv-{uuid.uuid4()}"
    user_id = "auth-002"  # Dr. John Smith
    cursor = conn.cursor()
    
    cursor.execute("""
        INSERT INTO investigations (investigation_id, title, flight_id, user_id, aircraft_type, status)
        VALUES (?, ?, ?, ?, ?, ?)
    """, (inv_id, "Engine Surge Analysis - AI402", "AI-402", user_id, "Boeing 787-8", "active"))
    
    # 4. Add Investigation Chats
    print("Seeding Chat History...")
    chat_entries = [
        ("system", f"Investigation started for AI-402. Analyzing FDR telemetry..."),
        ("user", "What was the N1 value for Engine 2 during the surge?"),
        ("assistant", json.dumps({
            "answer": "During the surge at 11:14:25 UTC, Engine 2 N1 dropped significantly from 92% to 45% within 3 seconds. This was accompanied by an EGT spike reaching 850°C.",
            "conclusion": "ENGINE_SURGE_DETECTED",
            "sources": [{"type": "flight", "flight_id": "AI-402"}],
            "confidence": 0.98
        })),
        ("user", "Check the maintenance manual for compressor cleaning intervals."),
        ("assistant", json.dumps({
            "answer": "According to the Boeing 787 Maintenance Manual (Section 72-00-00), compressor cleaning is recommended every 1000 flight cycles or after suspected foreign object ingestion.",
            "conclusion": "REFERENCE_PROCEDURE_72-00",
            "sources": [{"type": "manual_chunk", "chunk_id": "P-1-0042", "pages": "112"}],
            "confidence": 0.95
        }))
    ]
    
    for sender, content in chat_entries:
        cursor.execute("""
            INSERT INTO investigation_chats (investigation_id, sender_type, content)
            VALUES (?, ?, ?)
        """, (inv_id, sender, content))
        
    # 5. Register Artifacts
    print("Registering FAISS Artifacts...")
    indices = [
        ("manual_index", "faiss", "backend/rag_index/index.faiss", "Primary manual vector index"),
        ("fdr_index", "faiss", "backend/rag_index/fdr_index.faiss", "FDR anomaly vector index")
    ]
    
    for name, atype, path, desc in indices:
        full_path = BASE_DIR / path
        if full_path.exists():
            register_artifact(name, atype, str(full_path), description=desc)

    # 6. Add some mock Chunks (normally done by build_paragraph_chunks.py)
    # We add a few to the 'chunks' table just to ensure UI has data to query
    cursor.execute("SELECT manual_id FROM manuals LIMIT 1")
    row = cursor.fetchone()
    if row:
        mid = row[0]
        cursor.execute("""
            INSERT OR IGNORE INTO chunks (manual_id, content, start_page, end_page, vector_id)
            VALUES (?, ?, ?, ?, ?)
        """, (mid, "SECTION 72: ENGINE GAS TURBINE. Subsection: Compressor Surge Recovery. If a surge is detected, decrease thrust lever... (Ref: Boeing IRM)", 112, 112, 42))

    conn.commit()
    conn.close()
    print("\nData Seeding Complete! The database is now realistic.")

if __name__ == "__main__":
    seed_data()
