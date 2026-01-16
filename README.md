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
- Refer Run_Guide.md

## Future Scope / Roadmap
1. **Visualization Engine**: Integrate Recharts to plot FDR parameters (Altitude vs Time, etc.).
2. **Audio Analysis**: Process CVR audio files for sentiment and keyword detection.
3. **Report Generation**: PDF export of investigation findings.
4. **Cloud Deployment**: Dockerize key components for scalable deployment.

