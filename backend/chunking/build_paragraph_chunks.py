import pdfplumber
import json
import re
import hashlib
from pathlib import Path
import sqlite3
import sys
import os

# Paths
BASE_DIR = Path(__file__).resolve().parent.parent
sys.path.append(str(BASE_DIR))
from utils.storage import get_connection

OUT_DIR = BASE_DIR / "data" / "chunks"
OUT_DIR.mkdir(parents=True, exist_ok=True)
OUT_PATH = OUT_DIR / "paragraph_chunks.jsonl"

# =======================
# REGEX
# =======================

SECTION_RE = re.compile(r"^SECTION\s+\d+:", re.I)
SUBSECTION_RE = re.compile(
    r"(Context|Technical Description|Critical FDR|Investigator’s Context|Emergency Procedure)",
    re.I
)

def process_manual(manual_id, pdf_path, doc_id):
    print(f"Processing manual: {doc_id} ({pdf_path})")
    if not os.path.exists(pdf_path):
        print(f"Skipping: File not found at {pdf_path}")
        return

    chunks = []
    current = {"section": None, "subsection": None, "text": [], "pages": []}
    
    with pdfplumber.open(pdf_path) as pdf:
        total_pages = len(pdf.pages)
        for page_num, page in enumerate(pdf.pages, start=1):
            text = page.extract_text()
            if not text: continue
            for raw in text.split("\n"):
                line = raw.strip()
                if not line: continue
                if SECTION_RE.match(line):
                    if current["text"]: chunks.append(current)
                    current = {"section": line, "subsection": None, "text": [], "pages": [page_num]}
                elif SUBSECTION_RE.match(line):
                    if current["text"]: chunks.append(current)
                    current = {"section": current.get("section"), "subsection": line, "text": [], "pages": [page_num]}
                else:
                    current["text"].append(line)
                    current["pages"].append(page_num)
    
    if current["text"]: chunks.append(current)

    conn = get_connection()
    # Clear old chunks for this manual
    conn.execute("DELETE FROM chunks WHERE manual_id = ?", (manual_id,))

    processed_records = []
    for i, c in enumerate(chunks):
        text = " ".join(c["text"]).strip()
        if len(text.split()) < 40: continue
        page_range = sorted(set(c["pages"]))
        content_hash = hashlib.sha256(text.encode("utf-8")).hexdigest()[:16]

        record = {
            "chunk_id": f"P-{manual_id}-{i:04d}",
            "manual_id": manual_id,
            "text": text,
            "page_start": page_range[0],
            "page_end": page_range[-1],
            "section": c["section"],
            "subsection": c["subsection"]
        }
        
        # Save to DB
        conn.execute("""
            INSERT INTO chunks (manual_id, content, start_page, end_page)
            VALUES (?, ?, ?, ?)
        """, (manual_id, text, page_range[0], page_range[-1]))
        
        processed_records.append(record)

    conn.commit()
    conn.close()
    return processed_records


if __name__ == "__main__":
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("""
        SELECT m.manual_id, rf.path, m.title 
        FROM manuals m
        JOIN raw_files rf ON m.raw_file_id = rf.id
    """)
    manuals_to_process = cursor.fetchall()
    conn.close()

    all_processed_chunks = []
    for mid, path, title in manuals_to_process:
        results = process_manual(mid, path, title)
        if results:
            all_processed_chunks.extend(results)

    # Write to master JSONL for vector indexing script to pick up
    with open(OUT_PATH, "w", encoding="utf-8") as f:
        for rec in all_processed_chunks:
            f.write(json.dumps(rec) + "\n")

    print(f"Processed {len(manuals_to_process)} manuals. Total chunks: {len(all_processed_chunks)}")
