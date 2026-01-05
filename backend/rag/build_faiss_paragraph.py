import json
import numpy as np
import faiss
from sentence_transformers import SentenceTransformer
from pathlib import Path

#CHUNKS_PATH = r"data\chunks\table_chunks.jsonl"
CHUNKS_PATH = r"data\chunks\paragraph_chunks.jsonl"
OUT_DIR = "rag_index"

Path(OUT_DIR).mkdir(exist_ok=True)

texts = []
metas = []

with open(CHUNKS_PATH, encoding="utf-8") as f:
    for line_no, line in enumerate(f, start=1):
        line = line.strip()
        if not line:
            continue

        c = json.loads(line)

        if "text" not in c:
            continue

        text = c["text"].strip()
        if len(text) < 80:
            continue

        texts.append(text)
        metas.append(c)

print(f"Paragraph chunks found: {len(texts)}")

if not texts:
    raise RuntimeError("No paragraph chunks found")

model = SentenceTransformer("sentence-transformers/all-mpnet-base-v2")

embeddings = model.encode(
    texts,
    batch_size=32,
    show_progress_bar=True,
    normalize_embeddings=True
)

embeddings = np.asarray(embeddings, dtype="float32")

dim = embeddings.shape[1]
index = faiss.IndexFlatIP(dim)
index.add(embeddings)

faiss.write_index(index, f"{OUT_DIR}/index.faiss")

with open(f"{OUT_DIR}/metadata.json", "w", encoding="utf-8") as f:
    json.dump(metas, f, ensure_ascii=False, indent=2)

print("FAISS index built successfully")
