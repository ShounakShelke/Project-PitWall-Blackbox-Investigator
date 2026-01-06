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

# ---- TABLE RAG ----
TABLE_INDEX_PATH = INDEX_DIR / "table_index.faiss"
TABLE_META_PATH  = INDEX_DIR / "table_metadata.json"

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

# State management
state = RAGState()

def load_indices():
    try:
        print("Initializing RAG indices and model...")
        # Paragraphs
        if PARA_INDEX_PATH.exists() and PARA_META_PATH.exists():
            state.para_index = faiss.read_index(str(PARA_INDEX_PATH))
            with PARA_META_PATH.open(encoding="utf-8") as f:
                state.para_meta = json.load(f)
        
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
            # Lazy load model only if indices actually exist or when first used
            if state.para_index or state.table_index or state.fdr_index:
                state.embed_model = SentenceTransformer("sentence-transformers/all-mpnet-base-v2")
    except Exception as e:
        print(f"Error loading RAG indices: {e}")

# Initial load - wrap in try to prevent crash on import
try:
    load_indices()
except:
    pass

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
                f"[time={meta.get('timestamp')} | case={meta.get('flight_case')} | score={f['score']:.3f}] - {f['text']}"
            )

    return "\n\n".join(blocks)

# =======================
# CALL OLLAMA (CHAT API)
# =======================

def call_ollama(context, query):
    system_prompt = (
        "You are Blackbox AI — the offline Aircraft Intelligence assistant. "
        "Your job: provide accurate answers. If local context is provided, use it rigorously. "
        "If NO context is provided, answer the user's general question politely using your internal knowledge, "
        "but keep it related to aviation/investigation if possible. "
        "Rules:\n"
        "1) Use provided evidence (Manuals, Tables, FDR) if available.\n"
        "2) If NO evidence is provided, still help the user with general info (e.g. 'What is a stall?').\n"
        "3) Return EXACTLY a JSON object with: answer, conclusion, sources, confidence.\n"
        "4) answer: concise synthesis (<= 300 words).\n"
        "5) conclusion: one-line summary/action.\n"
        "6) sources: list of {\"type\": \"manual_chunk\", \"chunk_id\": ...} or [].\n"
        "7) confidence: 0.0 to 1.0.\n"
        "8) Format JSON ONLY."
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

    try:
        r = requests.post(
            "http://localhost:11434/api/chat",
            json=payload,
            timeout=10 # Shortened timeout for UX if down
        )
        r.raise_for_status()
        content_str = r.json()["message"]["content"].strip()
        return content_str
    except Exception as e:
        print(f"Ollama connection error (Switching to Simulation Mode): {e}")
        
        # Build a structured 'Offline Analysis Report'
        lines = [
            "⚠️ **SYSTEM NOTE: Ollama Offline. Simulation mode active.**",
            "Deep neural synthesis is unavailable. Displaying exact matches from technical manuals and flight data:",
            ""
        ]
        
        sections = context.split("\n\n")
        has_content = False
        
        for section in sections:
            if not section.strip(): continue
            
            header = None
            if section.startswith("###"):
                header = section.split("\n")[0].replace("### ", "").title()
                content_lines = section.split("\n")[1:]
            else:
                content_lines = [section]

            processed_lines = []
            for line in content_lines:
                line = line.strip()
                if not line or line.startswith("[T-"): continue # Skip raw table IDs if no text
                
                # Cleanup citation handles
                if "]" in line and line.startswith("["):
                    line = line.split("]", 1)[1].strip()
                
                if line:
                    processed_lines.append(f"• {line[:500]}{'...' if len(line) > 500 else ''}")

            if processed_lines:
                if header: lines.append(f"**{header}:**")
                lines.extend(processed_lines)
                lines.append("")
                has_content = True

        if not has_content:
            lines.append("_No specific evidence found in local indices._")
        
        return json.dumps({
            "answer": "\n".join(lines),
            "conclusion": "OFFLINE SEARCH COMPLETED",
            "sources": [{"type": "system", "chunk_id": "OFFLINE_SIM"}],
            "confidence": 0.4
        })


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
