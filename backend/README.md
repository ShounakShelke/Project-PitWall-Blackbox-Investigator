# Aerothon Flight Investigator: Master Project Guide

This comprehensive guide covers the mission, architecture, setup, and operation of the Flight RAG (Retrieval-Augmented Generation) system, an offline Aircraft Intelligence agent named **Blackbox AI**.

---

## Mission
To provide aviation investigators with an offline, secure, and intelligent "Second Pair of Eyes" that can instantly correlate gigabytes of raw Flight Data Recorder (FDR) sensor data with thousands of pages of Technical Manuals.

---

## Quick Start (The "Fast" Way)
If you already have prerequisites (Python, Ollama) installed, use these commands to get insights quickly.

1. **Start Ollama Engine**:
   ```powershell
   # Ensure Llama3 is pulled
   ollama pull llama3
   # Start the server (if not already running)
   ollama serve
   ```

2. **Initialize & Process Everything**:
   ```powershell
   # Run the unified initialization
   python utils/db_init.py
   python chunking/build_paragraph_chunks.py
   python model_training/predict_and_update_training.py
   ```

3. **Fast Single Query CLI**:
   ```powershell
   python rag/run_single_query.py "Provide the engine failure recovery procedure."
   ```

4. **View Database**:
   To inspect the stored data (manuals, flights, artifacts) in table format:
   ```powershell
   python utils/view_db.py
   ```

---

## Core Stack
- **Database**: SQLite (Centralized storage for PDFs, JSONL, Model Artifacts, and FAISS pointers)
- **Vectors**: FAISS (Indexing manual chunks and FDR events)
- **Model**: Random Forest (FDR classification) + Llama 3 (via Ollama)
- **Logic**: Python-based Retrieval-Augmented Generation (RAG)

---

## Project Architecture & Core Components

### 1. Data Layer (`/data`, `/FDR_input`)
- **FDR Streams**: contains technical manuals (PDF/JSONL) and raw sensor telemetry from Flight Data Recorders.
- **SQLite Data Vault**: `data/flight_rag.db` is the persistent database ensuring every investigation is reproducible. It tracks all ingested files, validated flight cases, and investigation artifacts.

### 2. Processing Layer (`/chunking`, `/model_training`)
- **The Classifier (The "Senses")**: Uses machine learning to detect flight phases and anomalies. It translates raw numbers (N1, EGT, Altitude) into human words. (`model_training/finetune_enhanced.py`)
- **Manual Chunking**: Breaks massive aircraft manuals into searchable paragraphs and tables. (`chunking/build_paragraph_chunks.py`)

### 3. Intelligence Layer (`/rag`, `/rag_index`)
- **The Vector Brain (The "Memory")**: Vectorized storage of manuals and flight summaries in FAISS. This allows "semantic search" where the system understands that a 'Compressor Stall' is related to 'Engine Surge' without needing an exact word match. (`rag_index/`)
- **The RAG Investigator (The "Reasoning")**: The bridge between Memory and Senses. It pulls relevant procedures from the Manual and sensor evidence from the FDR, then asks **Llama 3** to provide a structured investigation report. (`rag/test_with_fdrnmanual.py`, `rag/run_single_query.py`)

---

## The Data Lifecycle
1.  **Ingestion**: Raw manuals and FDR files are uploaded and registered in SQLite.
2.  **Processing**: Manuals are chunked; FDR data is classified for flight cases by the ML model.
3.  **Indexing**: Content is vectorized and stored in FAISS for retrieval.
4.  **Querying**: User asks a question -> Relevant evidence is retrieved from both manuals and FDR logs -> AI generates a JSON-formatted answer with evidence citations and confidence scores.

---

## Administrator Workflows

### 1. Adding a New Manual
1.  **Ingest**: Run `utils.storage.ingest_file("path/to/manual.pdf")` to save the blob to SQLite.
2.  **Chunk**: Run `python chunking/build_paragraph_chunks.py`. This pulls the manual from the DB and creates text chunks.
3.  **Index**: Ensure the FAISS index is updated to include the new chunks.

### 2. Processing new FDR Data
1.  Place raw JSONL in `FDR_input/`.
2.  Run `python model_training/predict_and_update_training.py`.
3.  The system will predict the "Flight Case", calculate similarity scores, and automatically register the results in SQLite.

### 3. Model Finetuning
To improve classification accuracy:
1.  Ensure new data is in the `historical/` folder.
2.  Run `python model_training/finetune_enhanced.py`.
3.  The script retrains the model, updates artifacts in SQLite, and logs performance.

---

## How to Run Different Modes

### A. Interactive Chat (Research Mode)
Best for deep-dive investigations where you want to ask follow-up questions.
```powershell
python rag/test_with_fdrnmanual.py
```

### B. Single Analysis (Rapid Mode)
Best for automated reporting or quick checks.
```powershell
python rag/run_single_query.py "Analyze flight Ahemdabad for anomalies."
```

---

## Optimization Tips for Speed
- **Context Pruning**: Retrieval scripts use `top_k=3` to reduce 'noise' sent to the AI, speeding up response time by ~40%.
- **Vector Similarity**: Using **Inner Product (IP)** search in FAISS for faster cross-referencing.
- **API Streaming**: We use streaming responses from Ollama to prevent "ReadTimeout" errors and provide real-time feedback (dots appearing as the AI thinks).

---

## Maintenance & Troubleshooting

### Behavior Contract
- **Offline Only**: Never reaches out to the internet; all data stays local.
- **Evidence-First**: Every answer must cite a manual `chunk_id` or FDR `timestamp`.
- **Structured Output**: Returns JSON with `answer`, `conclusion`, `sources`, and `confidence`.

### Cleanup
To remove entries marked as temporary from the database and disk:
- Access `utils.storage.cleanup_temporary_files()` via an admin script.

### Troubleshooting
- **Ollama Connection**: Ensure `ollama serve` is running on port `11434`.
- **Missing Chunks**: Verify the manual was first ingested into the `manuals` table before running the chunker.
- **DB Lock**: SQLite is in `WAL` mode; however, ensure no other processes are holding exclusive locks during batch ingestion.

---
