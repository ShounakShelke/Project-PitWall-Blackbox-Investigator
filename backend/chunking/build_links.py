import json
import re

PARA_PATH = "data/chunks/paragraph_chunks.jsonl"
TABLE_PATH = "data/chunks/table_chunks.jsonl"
OUT_PATH = "data/chunks/links.jsonl"

def tokenize(text):
    return set(re.findall(r"[A-Za-z]{4,}", text.lower()))

paras = [json.loads(l) for l in open(PARA_PATH, encoding="utf-8")]
tables = [json.loads(l) for l in open(TABLE_PATH, encoding="utf-8")]

with open(OUT_PATH, "w", encoding="utf-8") as out:
    for p in paras:
        p_tokens = tokenize(p["text"])
        p_pages = set(p["page_range"])

        linked = []

        for t in tables:
            t_pages = set(t["page_range"])

            # Rule 1: page proximity
            page_overlap = p_pages & t_pages

            # Rule 2: semantic overlap
            table_text = " ".join(
                " ".join(map(str, r.values())) for r in t["rows"]
            )
            t_tokens = tokenize(table_text)

            semantic_overlap = len(p_tokens & t_tokens) >= 3

            if page_overlap or semantic_overlap:
                linked.append(t["chunk_id"])

        if linked:
            out.write(json.dumps({
                "paragraph_chunk": p["chunk_id"],
                "linked_tables": linked
            }) + "\n")

print("Linking complete")
