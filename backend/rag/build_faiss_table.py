import json
import numpy as np
import faiss
from sentence_transformers import SentenceTransformer
from pathlib import Path

# =======================
# PATHS
# =======================

BASE_DIR = Path(__file__).resolve().parent.parent
CHUNKS_PATH = BASE_DIR / "data" / "chunks" / "table_chunks.jsonl"
OUT_DIR = BASE_DIR / "rag_index"

OUT_DIR.mkdir(exist_ok=True)

# =======================
# LOAD TABLE CHUNKS
# =======================

texts = []
metas = []

with CHUNKS_PATH.open(encoding="utf-8") as f:
    for line_no, line in enumerate(f, start=1):
        line = line.strip()
        if not line:
            continue

        table = json.loads(line)

        rows = table.get("rows", [])
        for r_idx, row in enumerate(rows):
            row_text = " | ".join(str(x) for x in row)

            if len(row_text) < 40:
                continue

            texts.append(row_text)
            metas.append({
                "chunk_id": f"{table['chunk_id']}_R{r_idx}",
                "parent_table": table["chunk_id"],
                "row": row
            })

print(f"Table rows indexed: {len(texts)}")

if not texts:
    raise RuntimeError("No table rows found")

# =======================
# EMBEDDING
# =======================

model = SentenceTransformer("sentence-transformers/all-mpnet-base-v2")

embeddings = model.encode(
    texts,
    batch_size=32,
    show_progress_bar=True,
    normalize_embeddings=True
)

embeddings = np.asarray(embeddings, dtype="float32")

# =======================
# FAISS
# =======================

dim = embeddings.shape[1]
index = faiss.IndexFlatIP(dim)
index.add(embeddings)

faiss.write_index(index, str(OUT_DIR / "table_index.faiss"))

with (OUT_DIR / "table_metadata.json").open("w", encoding="utf-8") as f:
    json.dump(metas, f, ensure_ascii=False, indent=2)

print("Table FAISS index built successfully")
