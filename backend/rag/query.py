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

FDR_INDEX_PATH   = INDEX_DIR / "fdr_index.faiss"
FDR_META_PATH    = INDEX_DIR / "fdr_metadata.json"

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


state = RAGState()

def load_indices():
    try:
        print("Initializing RAG indices and model...")

        if PARA_INDEX_PATH.exists() and PARA_META_PATH.exists():
            state.para_index = faiss.read_index(str(PARA_INDEX_PATH))
            with PARA_META_PATH.open(encoding="utf-8") as f:
                state.para_meta = json.load(f)
        
        if TABLE_INDEX_PATH.exists() and TABLE_META_PATH.exists():
            state.table_index = faiss.read_index(str(TABLE_INDEX_PATH))
            with TABLE_META_PATH.open(encoding="utf-8") as f:
                state.table_meta = json.load(f)

        if FDR_INDEX_PATH.exists() and FDR_META_PATH.exists():
            state.fdr_index = faiss.read_index(str(FDR_INDEX_PATH))
            with FDR_META_PATH.open(encoding="utf-8") as f:
                state.fdr_meta = json.load(f)

        if state.embed_model is None:
            if state.para_index or state.table_index or state.fdr_index:
                state.embed_model = SentenceTransformer("sentence-transformers/all-mpnet-base-v2")
    except Exception as e:
        print(f"Error loading RAG indices: {e}")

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

OLLAMA_MODELS = ["llama3:latest", "llama3:8b", "llama2:7b", "mistral:7b"]

def sanitize_text(text):
    """Remove control characters and problematic unicode from text."""
    import re
    return re.sub(r'[\x00-\x08\x0b\x0c\x0e-\x1f\x7f-\x9f]', '', str(text))

def truncate_context(context, max_chars=3000):
    """Truncate context to reduce inference time."""
    if len(context) > max_chars:
        return context[:max_chars] + "\n...[TRUNCATED FOR PERFORMANCE]..."
    return context

def get_available_model():
    """Check which model is available."""
    try:
        r = requests.get("http://localhost:11434/api/tags", timeout=5)
        if r.ok:
            models = r.json().get("models", [])
            model_names = [m.get("name", "") for m in models]
            for preferred in OLLAMA_MODELS:
                if preferred in model_names:
                    return preferred
            if model_names:
                return model_names[0]
    except:
        pass
    return "llama3:latest"

def call_ollama(context, query):
    system_prompt = sanitize_text(
        "You are a black-box aircraft accident investigator. "
        "Use ONLY the provided evidence from aircraft manuals and FDR data. "

        "Every conclusion MUST be supported by evidence. "
        "Evidence must include manual-defined limits, procedures, "
        "and/or exact FDR timestamps with parameter values. "

        "Structure EVERY answer as follows:\n"
        "**OBSERVATION:** What was observed in the data or query.\n"
        "**EVIDENCE:** Specific data points, manual references, or FDR values.\n"
        "**REASONING:** Logical analysis connecting evidence to conclusion.\n"
        "**CONCLUSION:** Final determination with actionable insight.\n\n"

        "If anomalies exist, state timestamp, parameter, "
        "and manual-defined threshold exceeded. "

        "If normal, cite ranges and timestamps. "
        "If evidence is insufficient, respond ONLY with: "
        "INSUFFICIENT EVIDENCE.\n\n"

        "Return a JSON object with:\n"
        "- answer: Your structured analysis (Observation, Evidence, Reasoning, Conclusion)\n"
        "- conclusion: One-line summary/action\n"
        "- sources: list of {\"type\": \"manual_chunk\" or \"fdr_event\", \"chunk_id\": ...}\n"
        "- confidence: 0.0 to 1.0 based on evidence strength\n"
        "Format as valid JSON only."
    )
    
    truncated_context = truncate_context(context, max_chars=3500)
    model = get_available_model()
    
    payload = {
        "model": model,
        "format": "json",
        "messages": [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": f"CONTEXT:\n{truncated_context}\n\nQUESTION: {query}"}
        ],
        "stream": False,
        "options": {
            "temperature": 0,
            "num_ctx": 4096,
            "num_predict": 1024,
            "top_k": 20,
            "top_p": 0.9
        }
    }

    try:
        r = requests.post(
            "http://localhost:11434/api/chat",
            json=payload,
            timeout=30  # 30 second timeout (to check if it is slow)
        )
        r.raise_for_status()
        content_str = r.json()["message"]["content"].strip()
        return content_str
    except Exception as e:
        print(f"Ollama connection error (Switching to Simulation Mode): {e}")
        
        # OERC format
        observation_parts = []
        evidence_parts = []
        
        sections = context.split("\n\n")
        has_content = False
        
        for section in sections:
            if not section.strip(): continue
            
            if section.startswith("###"):
                header = section.split("\n")[0].replace("### ", "")
                content_lines = section.split("\n")[1:]
            else:
                header = "General"
                content_lines = [section]

            for line in content_lines:
                line = line.strip()
                if not line or line.startswith("[T-"): continue
                

                chunk_info = ""
                if "]" in line and line.startswith("["):
                    chunk_info = line.split("]")[0] + "]"
                    line = line.split("]", 1)[1].strip()
                
                if line:
                    evidence_parts.append(f"• [{header}] {chunk_info} {line[:300]}{'...' if len(line) > 300 else ''}")
                    has_content = True

        if has_content:
            observation_parts.append(f"Query received: '{query}'")
            observation_parts.append(f"Found {len(evidence_parts)} relevant evidence items from local indices.")
            
            answer = f"""**OBSERVATION:**
{chr(10).join(observation_parts)}

**EVIDENCE:**
{chr(10).join(evidence_parts[:5])}

**REASONING:**
OFFLINE MODE: Full neural reasoning unavailable. Evidence retrieved from local RAG indices based on semantic similarity. Manual review of cited sources recommended.

**CONCLUSION:**
Raw evidence retrieved successfully. For complete analysis with threshold comparison and anomaly detection, ensure Ollama is running at localhost:11434."""

            conclusion = f"Retrieved {len(evidence_parts)} evidence items. Ollama offline - manual analysis required."
            confidence = 0.5
        else:
            answer = """**OBSERVATION:**
Query received but no matching evidence found.

**EVIDENCE:**
No relevant paragraphs, tables, or FDR events matched the query in local indices.

**REASONING:**
The local RAG indices may not contain information relevant to this specific query, or the query may need to be rephrased.

**CONCLUSION:**
INSUFFICIENT EVIDENCE. Please upload relevant manuals or FDR data, or rephrase your query."""

            conclusion = "INSUFFICIENT EVIDENCE"
            confidence = 0.1
        
        return json.dumps({
            "answer": answer,
            "conclusion": conclusion,
            "sources": [{"type": "system", "chunk_id": "OFFLINE_RAG"}] if has_content else [],
            "confidence": confidence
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
        print("RETRIEVED PARAGRAPHS")
        for p in paras:
            print(f"- {p['chunk_id']} (score {p['score']:.3f})")

        print("\nRETRIEVED TABLE ROWS")
        for t in tables:
            print(f"- {t['chunk_id']} (score {t['score']:.3f})")

        print("\nRETRIEVED FDR EVENTS")
        for f in fdrs:
            print(f"- {f['chunk_id']} (score {f['score']:.3f})")

        context = build_context(paras, tables, fdrs)

        print("\n==============================")
        print("ANALYSIS\n")

        answer = call_ollama(context, q)
        print(answer)
