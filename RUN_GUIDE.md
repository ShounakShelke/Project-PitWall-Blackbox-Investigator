# Simple Run Guide

Follow these steps to get the AeroInvestigator project up and running locally.

## Prerequisites
- **Ollama**: Required for the RAG chatbot. 
  - Install from [ollama.com](https://ollama.com).
  - Run `ollama pull llama3` to download the model.
  - Run `ollama run llama3` and `ollama run llama2`.
  - Start the server with `ollama serve` (runs in background on Windows).
  - **Troubleshooting Slow Responses**:
    - Ensure no other heavy applications are running
    - Close and reopen Ollama if it's unresponsive
    - The system uses optimized settings (smaller context window, limited tokens)
  - **Note**: If Ollama is not running or slow, the system will automatically switch to **Simulation Mode** (Offline) with RAG-based evidence retrieval.

---

## 1. Backend Setup
**IMPORTANT**: All backend commands must be run from the **PROJECT ROOT** folder (`Aerothon-HackStreet`), NOT inside the `backend` folder.

1.  **Open a terminal** in the root directory:
    ```powershell
    # Verify you are in the root (should see backend, frontend, folders)
    ls
    ```
2.  **Install dependencies**:
    ```bash
    pip install -r backend/requirements.txt
    ```
3.  **Initialize & Seed Data** (Optional but recommended):
    ```bash
    # Set PYTHONPATH to current directory (Windows PowerShell)
    $env:PYTHONPATH="."
    python backend/utils/seed_data_enhanced.py
    ```
4.  **Run the API**:
    ```bash
    uvicorn backend.main:app --host 0.0.0.0 --port 8000 --reload
    ```
    *The API will be available at http://localhost:8000*
    
    > **Troubleshooting**: If you see `ModuleNotFoundError: No module named 'backend'`, ensure you are running the command from the root folder, not inside `backend/`.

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
