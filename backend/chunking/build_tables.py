import pdfplumber
import json
from pathlib import Path

PDF_PATH = "data/B787-IRM-Manual.pdf"
OUT_PATH = "data/chunks/table_chunks.jsonl"

Path("data/chunks").mkdir(parents=True, exist_ok=True)

def clean(row):
    return [c.strip() if c else "" for c in row]

table_id = 0

with pdfplumber.open(PDF_PATH) as pdf, \
     open(OUT_PATH, "w", encoding="utf-8") as out:

    for page_num, page in enumerate(pdf.pages, start=1):
        for table in page.extract_tables():
            if not table or len(table) < 2:
                continue

            headers = clean(table[0])
            rows = []

            for r in table[1:]:
                if len(r) == len(headers):
                    rows.append({headers[i]: r[i] for i in range(len(headers))})

            if not headers or not rows:
                continue

            out.write(json.dumps({
                "chunk_id": f"T-{table_id:04d}",
                "chunk_type": "table",
                "page_range": [page_num],
                "columns": headers,
                "rows": rows,
                "source": "B787-IRM"
            }) + "\n")

            table_id += 1

print("Table chunks created")
