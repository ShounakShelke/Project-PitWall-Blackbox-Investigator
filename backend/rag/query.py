import json
import faiss
import numpy as np
import requests
from sentence_transformers import SentenceTransformer
from pathlib import Path

# =======================
# PATHS
# =======================

BASE_DIR = Path(__file__).resolve().parent.parent  # llama_tut
INDEX_DIR = BASE_DIR / "rag_index"

PARA_INDEX_PATH = INDEX_DIR / "index.faiss"
PARA_META_PATH  = INDEX_DIR / "metadata.json"

TABLE_INDEX_PATH = INDEX_DIR / "table_index.faiss"
TABLE_META_PATH  = INDEX_DIR / "table_metadata.json"

# =======================
# LOAD INDICES + METADATA
# =======================

# Paragraphs
para_index = faiss.read_index(str(PARA_INDEX_PATH))
with PARA_META_PATH.open(encoding="utf-8") as f:
    para_meta = json.load(f)

# Tables
table_index = faiss.read_index(str(TABLE_INDEX_PATH))
with TABLE_META_PATH.open(encoding="utf-8") as f:
    table_meta = json.load(f)

print(f"Paragraph index loaded | {para_index.ntotal} vectors")
print(f"Table index loaded     | {table_index.ntotal} rows")

embed_model = SentenceTransformer("sentence-transformers/all-mpnet-base-v2")

# =======================
# RETRIEVAL
# =======================

def retrieve_from_index(index, meta, query, top_k, min_score):
    q_emb = embed_model.encode(
        [query],
        normalize_embeddings=True
    ).astype("float32")

    scores, ids = index.search(q_emb, top_k)

    results = []
    for score, idx in zip(scores[0], ids[0]):
        if idx == -1 or score < min_score:
            continue

        results.append({
            "chunk_id": meta[idx].get("chunk_id", f"IDX-{idx}"),
            "text": meta[idx].get("text", ""),
            "score": float(score)
        })

    return results


def retrieve_all(query):
    paragraphs = retrieve_from_index(
        para_index, para_meta, query,
        top_k=5, min_score=0.35
    )

    tables = retrieve_from_index(
        table_index, table_meta, query,
        top_k=4, min_score=0.30
    )

    return paragraphs, tables

# =======================
# BUILD CONTEXT
# =======================

def build_context(paragraphs, tables):
    blocks = []

    if paragraphs:
        blocks.append("### PARAGRAPH EVIDENCE")
        for p in paragraphs:
            blocks.append(
                f"[{p['chunk_id']} | score={p['score']:.3f}]\n{p['text']}"
            )

    if tables:
        blocks.append("\n### TABLE EVIDENCE")
        for t in tables:
            blocks.append(
                f"[{t['chunk_id']} | score={t['score']:.3f}]\n{t['text']}"
            )

    return "\n\n".join(blocks)

# =======================
# CALL OLLAMA (CHAT API)
# =======================

def call_ollama(context, query):
    payload = {
        "model": "llama3:latest",
        "messages": [
            {
                "role": "system",
                "content": (
                    "You are an aviation safety investigator. "
                    "Use ONLY the provided evidence. "
                    "Correlate parameters and numeric thresholds. "
                    "If evidence is insufficient, say INSUFFICIENT EVIDENCE. "
                    "Do not guess."
                )
            },
            {
                "role": "user",
                "content": f"{context}\n\nQUESTION:\n{query}"
            }
        ],
        "stream": False,
        "options": {"temperature": 0}
    }

    r = requests.post(
        "http://localhost:11434/api/chat",
        json=payload,
        timeout=120
    )
    r.raise_for_status()
    return r.json()["message"]["content"].strip()

# =======================
# CLI
# =======================

if __name__ == "__main__":
    while True:
        q = input("\nQuery (type 'exit'): ").strip()
        if q.lower() == "exit":
            break

        paras, tables = retrieve_all(q)

        if not paras and not tables:
            print("\nINSUFFICIENT EVIDENCE")
            continue

        print("\n==============================")
        print("RETRIEVED PARAGRAPHS")
        for p in paras:
            print(f"- {p['chunk_id']} (score {p['score']:.3f})")

        print("\nRETRIEVED TABLE ROWS")
        for t in tables:
            print(f"- {t['chunk_id']} (score {t['score']:.3f})")

        context = build_context(paras, tables)

        print("\n==============================")
        print("ANALYSIS\n")

        answer = call_ollama(context, q)
        print(answer)
