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

RAG_DIR = BASE_DIR / "rag_index"

# ---- MANUAL RAG ----
PARA_INDEX_PATH  = RAG_DIR / "index.faiss"
PARA_META_PATH   = RAG_DIR / "metadata.json"

TABLE_INDEX_PATH = RAG_DIR / "table_index.faiss"
TABLE_META_PATH  = RAG_DIR / "table_metadata.json"

# ---- NEW FDR RAG ----
FDR_INDEX_PATH   = RAG_DIR / "fdr_index.faiss"
FDR_META_PATH    = RAG_DIR / "fdr_metadata.json"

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
print(f"FDR events (NEW)  | {fdr_index.ntotal}")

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
        top_k=6, min_score=0.30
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
                f"[time={meta.get('timestamp')} | "
                f"case={meta.get('flight_case')} | "
                f"similarity={meta.get('similarity_score')} | "
                f"score={f['score']:.3f}]"
            )

    return "\n\n".join(blocks)

# =======================
# OLLAMA CALL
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
        "stream": True,
        "options": {"temperature": 0}
    }

    print("--- Calling Blackbox AI Engine (Ollama)... [Generating Response] ---")
    try:
        full_response = ""
        with requests.post("http://localhost:11434/api/chat", json=payload, stream=True, timeout=30) as r:
            r.raise_for_status()
            for line in r.iter_lines():
                if line:
                    body = json.loads(line)
                    if "message" in body and "content" in body["message"]:
                        chunk = body["message"]["content"]
                        full_response += chunk
                        # Visual feedback (dot per chunk) to show it's alive
                        print(".", end="", flush=True)
        
        print("\n") # Newline after dots
        return full_response
    except requests.exceptions.ReadTimeout:
        return json.dumps({
            "answer": "The request to the AI engine timed out. The context might be too large or the system is under heavy load.",
            "conclusion": "ERROR: AI Timeout",
            "sources": [],
            "confidence": 0.0
        })
    except Exception as e:
        return json.dumps({
            "answer": f"An error occurred: {str(e)}",
            "conclusion": "ERROR: Engine Failure",
            "sources": [],
            "confidence": 0.0
        })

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
            print(
                f"- FDR event        | "
                f"{f['meta'].get('timestamp')} | "
                f"{f['meta'].get('flight_case')} | "
                f"({f['score']:.3f})"
            )

        context = build_context(paras, tables, fdrs)

        print("\n==============================")
        print("ANALYSIS\n")

        answer = call_ollama(context, q)
        print(answer)
