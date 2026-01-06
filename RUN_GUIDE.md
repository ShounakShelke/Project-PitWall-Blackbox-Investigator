# Simple Run Guide

Follow these steps to get the AeroInvestigator project up and running locally.

## Prerequisites
- **Ollama**: Required for the RAG chatbot. 
  - Install from [ollama.com](https://ollama.com).
  - Run `ollama run llama3` to download the model.
  - **Note**: If Ollama is not running, the system will automatically switch to **Simulation Mode** (Offline) for the chatbot.

---

## 1. Backend Setup
1.  **Open a terminal** and navigate to the root directory.
2.  **Install dependencies**:
    ```bash
    pip install -r backend/requirements.txt
    ```
3.  **Initialize & Seed Data** (Optional but recommended):
    ```bash
    $env:PYTHONPATH="."
    python backend/utils/seed_data_enhanced.py
    ```
4.  **Run the API**:
    ```bash
    uvicorn backend.main:app --host 0.0.0.0 --port 8000 --reload
    ```
    *The API will be available at http://localhost:8000*

---

## 2. Frontend Setup
1.  **Open a new terminal** and navigate to the `frontend` directory.
    ```bash
    cd frontend
    ```
2.  **Install dependencies**:
    ```bash
    npm install
    ```
3.  **Run the application**:
    ```bash
    npm run dev
    ```
    *The app will be available at http://localhost:5173*

---

## Default Credentials
- **Admin**: `admin@aeroinvestigator.gov` / `admin123`
- **Investigator**: `investigator@ntsb.gov` / `ntsb123`
