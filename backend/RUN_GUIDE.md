# 🚀 Step-by-Step Execution Guide

Follow these steps in order to set up, train, and run the Flight RAG system.

---

## 1️⃣ Environment Setup
First, ensure you have Python installed and the necessary dependencies.

```powershell
# Install required libraries
pip install -r requirements.txt

# Ensure Ollama is running (External requirement)
# Open a new terminal and run:
# ollama serve
# Then pull the model if you haven't:
# ollama pull llama3
```

---

## 2️⃣ Database Initialization
Initialize the SQLite database and create the schema.

```powershell
python utils/db_init.py
```
*Verification: You should see a `data/flight_rag.db` file created.*

---

## 3️⃣ Knowledge Base Ingestion (Manuals)
Add your aircraft technical manuals to the system.

```powershell
# Step A: Ingest the PDF into the database
# Note: You can use a script or the interactive utility if built. 
# For now, ensure the PDF is in 'data/B787-IRM-Manual.pdf' and registered.

# Step B: Create chunks from the manuals
python chunking/build_paragraph_chunks.py
```
*Verification: `data/chunks/paragraph_chunks.jsonl` will be created with text segments.*

---

## 4️⃣ FDR Model Finetuning (Optional but Recommended)
Train the classification model using historical flight data.

```powershell
python model_training/finetune_enhanced.py
```
*This combines original training data with files in `historical/` and saves the model to `model_training/fdr_flightcase_classifier.pkl`.*

---

## 5️⃣ FDR Data Processing Pipeline
Process raw Flight Data Recorder (FDR) streams for analysis.

1. Place your target `.jsonl` file in `FDR_input/`.
2. Update the `INPUT_JSONL` path in `model_training/predict_and_update_training.py` if necessary.
3. Run the pipeline:

```powershell
python model_training/predict_and_update_training.py
```
*This will:*
- *Predict flight cases.*
- *Generate human-readable RAG text.*
- *Build the FAISS vector index in `rag_index/`.*

---

## 6️⃣ Run the RAG Chat Agent
Now you can query the system about specific flights or manual procedures.

```powershell
python rag/test_with_fdrnmanual.py
```

### Example Queries:
- "What happened during the turbulence encounter on flight UA 921?"
- "Provide the engine failure recovery procedure from the manual for a B787."
- "Are there any anomalies in metadata timestamps for flight AI 7?"

---

## 🧹 Maintenance (Admin)
To clean up temporary files and artifacts:
- Use the `cleanup_temporary_files()` function in `utils/storage.py`.
