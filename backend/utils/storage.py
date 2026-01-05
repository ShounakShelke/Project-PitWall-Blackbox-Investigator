"""
Centralized Storage Utility for Flight RAG System
================================================
Handles all SQLite operations for:
1. PDFs (Manuals)
2. JSON/JSONL (Raw FDR data / Model descriptions)
3. Model artifacts (PKL, CSV, Vectors)
4. Lifecycle management (Temporary vs Permanent)
"""

import sqlite3
import hashlib
import json
import os
from pathlib import Path
from datetime import datetime

# Paths
BASE_DIR = Path(__file__).resolve().parent.parent
DB_PATH = BASE_DIR / "data" / "flight_rag.db"


def get_connection():
    """Get SQLite connection with performance PRAGMAs."""
    conn = sqlite3.connect(DB_PATH)
    conn.execute("PRAGMA journal_mode=WAL")
    conn.execute("PRAGMA synchronous=NORMAL")
    conn.execute("PRAGMA foreign_keys=ON")
    return conn


def calculate_md5(file_path):
    """Calculate MD5 hash of a file."""
    hash_md5 = hashlib.md5()
    with open(file_path, "rb") as f:
        for chunk in iter(lambda: f.read(4096), b""):
            hash_md5.update(chunk)
    return hash_md5.hexdigest()


def ingest_file(file_path, uploaded_by="system", is_temporary=False):
    """
    Ingest a file (PDF, JSON, JSONL) into the raw_files table as a BLOB.
    
    Returns:
        The ID of the inserted record.
    """
    path = Path(file_path)
    if not path.exists():
        raise FileNotFoundError(f"File not found: {file_path}")

    filename = path.name
    file_type = path.suffix[1:].lower()  # pdf, json, jsonl
    md5 = calculate_md5(file_path)
    
    with open(file_path, "rb") as f:
        file_blob = f.read()

    conn = get_connection()
    cursor = conn.cursor()
    
    # Check if MD5 already exists to prevent duplicates
    cursor.execute("SELECT id FROM raw_files WHERE md5 = ?", (md5,))
    row = cursor.fetchone()
    if row:
        print(f"File '{filename}' already exists (MD5 match). Skipping ingestion.")
        conn.close()
        return row[0]

    cursor.execute("""
        INSERT INTO raw_files (filename, file_type, path, blob, md5, uploaded_by, temporary)
        VALUES (?, ?, ?, ?, ?, ?, ?)
    """, (filename, file_type, str(path), sqlite3.Binary(file_blob), md5, uploaded_by, 1 if is_temporary else 0))
    
    file_id = cursor.lastrowid
    
    # If it's a PDF, also register in manuals table
    if file_type == "pdf":
        cursor.execute("""
            INSERT INTO manuals (raw_file_id, title)
            VALUES (?, ?)
        """, (file_id, filename.replace(".pdf", "")))
        print(f"Manual registered: {filename}")
    else:
        print(f"Raw file ingested: {filename} ({file_type})")

    conn.commit()
    conn.close()
    return file_id


def register_artifact(name, artifact_type, file_path, lifecycle="permanent", description=""):
    """
    Register a model artifact (pkl, csv, faiss) in the artifacts table.
    """
    path = Path(file_path)
    if not path.exists():
        print(f"Warning: Artifact file not found at {file_path}")
        return None

    md5 = calculate_md5(file_path)
    conn = get_connection()
    
    try:
        conn.execute("""
            INSERT OR REPLACE INTO artifacts (name, type, path, md5, lifecycle, description)
            VALUES (?, ?, ?, ?, ?, ?)
        """, (name, artifact_type, str(path), md5, lifecycle, description))
        conn.commit()
        print(f"Artifact registered: {name} ({artifact_type}) [{lifecycle}]")
    except Exception as e:
        print(f"Error registering artifact {name}: {e}")
    finally:
        conn.close()


def save_flight_record(flight_number, date_utc, route, raw_json_path, classification, confidence):
    """
    Save a processed flight record into the flights table.
    """
    path = Path(raw_json_path)
    if not path.exists():
        print(f"Warning: Raw JSON not found at {raw_json_path}")
        return None

    with open(raw_json_path, "rb") as f:
        blob = f.read()

    conn = get_connection()
    try:
        conn.execute("""
            INSERT INTO flights (flight_number, date_utc, route, raw_json, classification, confidence)
            VALUES (?, ?, ?, ?, ?, ?)
        """, (flight_number, date_utc, route, sqlite3.Binary(blob), classification, confidence))
        conn.commit()
        print(f"Flight record saved: {flight_number} ({classification})")
    except Exception as e:
        print(f"Error saving flight record: {e}")
    finally:
        conn.close()


def cleanup_temporary_files():
    """
    Remove entries marked as temporary from raw_files and artifacts.
    Also deletes the files from disk if they exist.
    """
    conn = get_connection()
    cursor = conn.cursor()
    
    print("\n🧹 Cleaning up temporary data...")
    
    # 1. Clean raw_files
    cursor.execute("SELECT path FROM raw_files WHERE temporary = 1")
    for (path_str,) in cursor.fetchall():
        if path_str and os.path.exists(path_str):
            os.remove(path_str)
            print(f"Deleted disk file: {path_str}")
    
    cursor.execute("DELETE FROM raw_files WHERE temporary = 1")
    
    # 2. Clean artifacts
    cursor.execute("SELECT path FROM artifacts WHERE lifecycle = 'temporary'")
    for (path_str,) in cursor.fetchall():
        if path_str and os.path.exists(path_str):
            os.remove(path_str)
            print(f"Deleted disk artifact: {path_str}")
            
    cursor.execute("DELETE FROM artifacts WHERE lifecycle = 'temporary'")
    
    conn.commit()
    conn.close()
    print("Cleanup complete.")


if __name__ == "__main__":
    # Test ingestion
    print("Running storage utility tests...")
    # ingest_file("FDR_input/test_turbulence_ua921.jsonl", is_temporary=True)
