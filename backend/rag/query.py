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

# ---- NEW FDR RAG ----
FDR_INDEX_PATH   = INDEX_DIR / "fdr_index.faiss"
FDR_META_PATH    = INDEX_DIR / "fdr_metadata.json"

# =======================
# LOAD INDICES + METADATA
# =======================

class RAGState:
    def __init__(self):
        self.para_index = None
        self.para_meta = []
        self.table_index = None
        self.table_meta = []
        self.fdr_index = None
        self.fdr_meta = []
        self.embed_model = None

state = RAGState()

def load_indices():
    print("Loading RAG indices...")
    # Paragraphs
    if PARA_INDEX_PATH.exists() and PARA_META_PATH.exists():
        state.para_index = faiss.read_index(str(PARA_INDEX_PATH))
        with PARA_META_PATH.open(encoding="utf-8") as f:
            state.para_meta = json.load(f)
    else:
        print("Warning: Paragraph index not found.")

    # Tables
    if TABLE_INDEX_PATH.exists() and TABLE_META_PATH.exists():
        state.table_index = faiss.read_index(str(TABLE_INDEX_PATH))
        with TABLE_META_PATH.open(encoding="utf-8") as f:
            state.table_meta = json.load(f)

    # FDR
    if FDR_INDEX_PATH.exists() and FDR_META_PATH.exists():
        state.fdr_index = faiss.read_index(str(FDR_INDEX_PATH))
        with FDR_META_PATH.open(encoding="utf-8") as f:
            state.fdr_meta = json.load(f)

    if state.embed_model is None:
        state.embed_model = SentenceTransformer("sentence-transformers/all-mpnet-base-v2")

# Initial load
load_indices()

def reload_indices():
    load_indices()

# =======================
# RETRIEVAL
# =======================

def retrieve_from_index(index, meta, query, top_k, min_score):
    if index is None:
        return []

    q_emb = state.embed_model.encode(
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
            "score": float(score),
            "meta": meta[idx]
        })

    return results


def retrieve_all(query):
    paragraphs = retrieve_from_index(
        state.para_index, state.para_meta, query,
        top_k=5, min_score=0.35
    )

    tables = retrieve_from_index(
        state.table_index, state.table_meta, query,
        top_k=4, min_score=0.30
    )

    fdr_events = retrieve_from_index(
        state.fdr_index, state.fdr_meta, query,
        top_k=6, min_score=0.30
    )

    return paragraphs, tables, fdr_events

# =======================
# BUILD CONTEXT
# =======================

def build_context(paragraphs, tables, fdr_events):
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
            
    if fdr_events:
        blocks.append("\n### FDR EVENT EVIDENCE")
        for f in fdr_events:
            meta = f["meta"]
            blocks.append(
                f"[time={meta.get('timestamp')} | case={meta.get('flight_case')} | score={f['score']:.3f}]"
            )

    return "\n\n".join(blocks)

# =======================
# CALL OLLAMA (CHAT API)
# =======================

def call_ollama(context, query):
    system_prompt = (
        "You are Blackbox AI — the offline Aircraft Intelligence RAG agent. "
        "Your job: provide accurate, reproducible retrieval-augmented answers using ONLY provided local context. "
        "Rules:\n"
        "1) Use the provided evidence (Manual Paragraphs, Tables, FDR events).\n"
        "2) Return EXACTLY a JSON object with: answer, conclusion, sources, confidence.\n"
        "3) answer: concise synthesis (<= 300 words).\n"
        "4) conclusion: one-line summary/action.\n"
        "5) sources: list of {\"type\": \"manual_chunk\", \"chunk_id\": ..., \"pages\": ...} or {\"type\": \"flight\", \"flight_id\": ...}.\n"
        "6) confidence: 0.0 to 1.0.\n"
        "7) If ambiguous, list conflicting IDs and say 'Ambiguity: consult section X.Y'.\n"
        "8) Format JSON ONLY. No preamble."
    )

    payload = {
        "model": "llama3:latest",
        "format": "json",
        "messages": [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": f"CONTEXT:\n{context}\n\nQUESTION: {query}"}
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
    # Ollama returns "message": {"content": "..."} where content is a JSON string
    content_str = r.json()["message"]["content"].strip()
    return content_str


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
