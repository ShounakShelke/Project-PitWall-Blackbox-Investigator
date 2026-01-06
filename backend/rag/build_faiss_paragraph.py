import json
import numpy as np
import faiss
from sentence_transformers import SentenceTransformer
from pathlib import Path

def rebuild_para_index(chunks_path=None, out_dir=None):
    if chunks_path is None:

        base_dir = Path(__file__).resolve().parent.parent.parent
        chunks_path = base_dir / "data" / "chunks" / "paragraph_chunks.jsonl"
    else:
        chunks_path = Path(chunks_path)
        
    if out_dir is None:
        out_dir = Path(__file__).resolve().parent.parent.parent / "rag_index"
    else:
        out_dir = Path(out_dir)

    out_dir.mkdir(exist_ok=True, parents=True)

    texts = []
    metas = []

    if not chunks_path.exists():
        print(f"Chunks path {chunks_path} not found.")
        return False

    with open(chunks_path, encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if not line: continue
            c = json.loads(line)
            if "text" not in c: continue
            text = c["text"].strip()
            if len(text) < 40: continue # Lowered threshold for more flexibility
            texts.append(text)
            metas.append(c)

    print(f"Paragraph chunks found: {len(texts)}")
    if not texts: return False

    model = SentenceTransformer("sentence-transformers/all-mpnet-base-v2")
    embeddings = model.encode(texts, batch_size=32, normalize_embeddings=True)
    embeddings = np.asarray(embeddings, dtype="float32")

    dim = embeddings.shape[1]
    index = faiss.IndexFlatIP(dim)
    index.add(embeddings)

    faiss.write_index(index, str(out_dir / "index.faiss"))
    with open(out_dir / "metadata.json", "w", encoding="utf-8") as f:
        json.dump(metas, f, ensure_ascii=False, indent=2)

    print("FAISS index built successfully")
    return True

if __name__ == "__main__":
    rebuild_para_index()

