# Aerothon Flight Investigator - Hackstreet

## Project Overview
Aerothon Flight Investigator is a comprehensive tool designed for aviation authorities to analyze flight data (FDR/CVR) and investigate incidents using AI-powered insights. The system combines traditional data analysis with Retrieval-Augmented Generation (RAG) to provide context-aware answers based on flight manuals and historical case data.

## Folder Structure
- **frontend/**: React + Vite application (UI).
- **backend/**: FastAPI + Python backend (Logic, AI, API).
- **database/**: SQL schemas and database scripts.
- **data/**: Raw data, uploads, manual PDFs, and vector stores.

## Key Features
- **Role-Based Access**: Separate portals for Authorities (Investigators) and Admins.
- **Flight Data Upload**: Support for CSV/JSON FDR data upload.
- **AI Investigation Chat**: RAG-powered chatbot to query flight manuals and analyze anomalies.
- **Data Visualization**: (Upcoming) Charts and graphs for flight parameters.
- **History Tracking**: Complete audit trail of investigations and chats.

## Setup & Run Guide

### Prerequisites
- Node.js (v18+)
- Python (v3.10+)
- Ollama (running locally with `llama3` model)

### 1. Backend
Run from the **project root directory**:
```bash
# Install dependencies
pip install -r backend/requirements.txt

# Start Server
uvicorn backend.main:app --host 0.0.0.0 --port 8000 --reload
```

### 2. Frontend
```bash
cd frontend
npm install
npm run dev
```

### 3. Database
The system uses SQLite. 
- The database file is auto-created at `backend/data/flight_rag.db`.
- Schema is applied on startup from `database/flight_rag_schema.sql`.
- Default users are seeded automatically:
  - Admin: `admin@aeroinvestigator.gov` / `admin123`
  - Investigator: `investigator@ntsb.gov` / `ntsb123`

## Future Scope / Roadmap
1. **Visualization Engine**: Integrate Recharts to plot FDR parameters (Altitude vs Time, etc.).
2. **Audio Analysis**: Process CVR audio files for sentiment and keyword detection.
3. **Report Generation**: PDF export of investigation findings.
4. **Cloud Deployment**: Dockerize key components for scalable deployment.

## Change Log
- **2026-01-06**: 
  - Restructured project folders (frontend, backend, database).
  - Implemented SQLite integration with Users and Investigations tables.
  - Added FastAPI router architecture.
  - Connected Frontend Auth to Backend API.
