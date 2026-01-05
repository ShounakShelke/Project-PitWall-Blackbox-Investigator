import json
import faiss
import numpy as np
import requests
from sentence_transformers import SentenceTransformer
from pathlib import Path
import unicodedata

# =======================
# TEXT SANITIZER
# =======================
def sanitize_text(text):
    if not isinstance(text, str):
        text = str(text)
    text = unicodedata.normalize("NFKD", text)
    return text.encode("ascii", "ignore").decode("ascii")

# =======================
# PATHS
# =======================
BASE_DIR = Path(__file__).resolve().parent.parent

# ---- MANUAL RAG ----
MANUAL_INDEX_DIR = BASE_DIR / "rag_index"

PARA_INDEX_PATH = MANUAL_INDEX_DIR / "index.faiss"
PARA_META_PATH  = MANUAL_INDEX_DIR / "metadata.json"

TABLE_INDEX_PATH = MANUAL_INDEX_DIR / "table_index.faiss"
TABLE_META_PATH  = MANUAL_INDEX_DIR / "table_metadata.json"

# ---- FDR RAG ----
FDR_INDEX_DIR = BASE_DIR / "fdr_rag_index"

FDR_INDEX_PATH = FDR_INDEX_DIR / "index.faiss"
FDR_META_PATH  = FDR_INDEX_DIR / "metadata.json"

# =======================
# LOAD INDICES
# =======================
para_index = faiss.read_index(str(PARA_INDEX_PATH))
para_meta  = json.loads(PARA_META_PATH.read_text(encoding="utf-8"))

table_index = faiss.read_index(str(TABLE_INDEX_PATH))
table_meta  = json.loads(TABLE_META_PATH.read_text(encoding="utf-8"))

fdr_index = faiss.read_index(str(FDR_INDEX_PATH))
fdr_meta  = json.loads(FDR_META_PATH.read_text(encoding="utf-8"))

print(f"Manual paragraphs | {para_index.ntotal}")
print(f"Manual tables     | {table_index.ntotal}")
print(f"FDR events        | {fdr_index.ntotal}")

embed_model = SentenceTransformer("sentence-transformers/all-mpnet-base-v2")

# =======================
# GENERIC RETRIEVAL
# =======================
def retrieve(index, meta, query, top_k, min_score):
    q_emb = embed_model.encode(
        [sanitize_text(query)],
        normalize_embeddings=True
    ).astype("float32")

    scores, ids = index.search(q_emb, top_k)

    results = []
    for score, idx in zip(scores[0], ids[0]):
        if idx == -1 or score < min_score:
            continue

        results.append({
            "id": meta[idx].get("chunk_id", f"IDX-{idx}"),
            "text": sanitize_text(meta[idx].get("text", "")),
            "score": float(score),
            "meta": meta[idx]
        })

    return results

# =======================
# RETRIEVE FROM ALL SOURCES
# =======================
def retrieve_all(query):
    manual_paras = retrieve(
        para_index, para_meta, query,
        top_k=5, min_score=0.35
    )

    manual_tables = retrieve(
        table_index, table_meta, query,
        top_k=4, min_score=0.30
    )

    fdr_events = retrieve(
        fdr_index, fdr_meta, query,
        top_k=5, min_score=0.30
    )

    return manual_paras, manual_tables, fdr_events

# =======================
# BUILD CONTEXT
# =======================
def build_context(paras, tables, fdrs):
    blocks = []

    if paras:
        blocks.append("### MANUAL PARAGRAPH EVIDENCE")
        for p in paras:
            blocks.append(
                f"[{p['id']} | score={p['score']:.3f}]\n{p['text']}"
            )

    if tables:
        blocks.append("\n### MANUAL TABLE EVIDENCE")
        for t in tables:
            blocks.append(
                f"[{t['id']} | score={t['score']:.3f}]\n{t['text']}"
            )

    if fdrs:
        blocks.append("\n### FDR EVENT EVIDENCE")
        for f in fdrs:
            meta = f["meta"]
            blocks.append(
                f"[{meta.get('source_file')} | "
                f"line {meta.get('line_number')} | "
                f"time {meta.get('timestamp')} | "
                f"score={f['score']:.3f}]"
            )

    return "\n\n".join(blocks)

# =======================
# OLLAMA CALL
# =======================
def call_ollama(context, query):
    payload = {
        "model": "llama3:latest",
        "messages": [
            {
                "role": "system",
                "content": sanitize_text(
                    "You are a black-box aircraft accident investigator. "
                    "Use ONLY the provided evidence from aircraft manuals and FDR data. "

                    "Every conclusion MUST be supported by evidence. "
                    "Evidence must include manual-defined limits, procedures, "
                    "and/or exact FDR timestamps with parameter values. "

                    "Structure EVERY answer as: "
                    "Observation, Evidence, Reasoning, Conclusion. "

                    "If anomalies exist, state timestamp, parameter, "
                    "and manual-defined threshold exceeded. "

                    "If normal, cite ranges and timestamps. "
                    "If evidence is insufficient, respond ONLY with: "
                    "INSUFFICIENT EVIDENCE."
                )
            },
            {
                "role": "user",
                "content": f"{context}\n\nQUESTION:\n{sanitize_text(query)}"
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
    return sanitize_text(r.json()["message"]["content"])

# =======================
# CLI
# =======================
if __name__ == "__main__":
    while True:
        q = input("\nQuery (type 'exit'): ").strip()
        if q.lower() == "exit":
            break

        paras, tables, fdrs = retrieve_all(q)

        if not paras and not tables and not fdrs:
            print("\nINSUFFICIENT EVIDENCE")
            continue

        print("\n==============================")
        print("RETRIEVED EVIDENCE")

        for p in paras:
            print(f"- Manual paragraph | {p['id']} ({p['score']:.3f})")
        for t in tables:
            print(f"- Manual table     | {t['id']} ({t['score']:.3f})")
        for f in fdrs:
            print(f"- FDR event        | {f['meta'].get('timestamp')} ({f['score']:.3f})")

        context = build_context(paras, tables, fdrs)

        print("\n==============================")
        print("ANALYSIS\n")

        answer = call_ollama(context, q)
        print(answer)
