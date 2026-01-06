# AeroInvestigator Exhaustive Project Structure

This document provides a detailed, file-by-file explanation of the entire AeroInvestigator codebase, including every subfolder and utility specialized for aviation safety investigation.

## Root Directory
- `.gitignore`: Excludes environment files, databases, large FAISS indices, and build artifacts from version control.
- `README.md`: High-level project documentation, mission statement, and key features.
- `REFINEMENTS_LOG.md`: A historical log of major technical refinements, security updates, and database migrations.
- `PROJECT_STRUCTURE.md`: This file—an exhaustive directory of the project's architecture.
- `RUN_GUIDE.md`: A simplified guide for setting up and running the application.
- `FUTURE_SCOPE.md`: Roadmap for advanced features (3D replay, multimodal RAG, etc.).
- `app.py`: Simple entry point script.

---

## backend/
The backend is a FastAPI-powered engine handling data ingestion, machine learning, and RAG-based analysis.

- `main.py`: The heart of the API. Sets up CORS, mounts static data directories, and routes requests to specialized modules.
- `requirements.txt`: Lists all Python dependencies (FastAPI, FAISS, Sentence-Transformers, etc.).
- `schemas.py`: Defines data models for API requests and responses using Pydantic.

### backend/routers/
Contains API route handlers, organized by feature area:
- `admin.py`: Administrative tools for system health and maintenance.
- `auth.py`: Secure authentication system managing users with **bcrypt** password hashing.
- `investigations.py`: The core investigative hub. Manages cases, chat history, and integrates the RAG query engine.
- `manuals.py`: Endpoints to list and serve aircraft manuals directly to the browser.
- `upload.py`: Handles complex flight data ingestion (CSV/JSON/JSONL) with validation and persistency.

### backend/utils/
Low-level utilities and helper scripts:
- `db_init.py`: Responsible for initializing the SQLite database and applying the SQL schema.
- `storage.py`: A robust file management utility that handles MD5 hashing, blob storage, and artifact registration.
- `seed_data_enhanced.py`: A comprehensive script that populates the DB with realistic aviation case data.
- `view_db.py`: A debugging utility to view database tables in the console.
- `check_seeding.py`: Verification script to ensure the database is correctly populated.

### backend/rag/
The Retrieval Augmented Generation system for extracting intelligence from manuals:
- `query.py`: orchestrates the retrieval process across text chunks, tables, and FDR records.
- `build_faiss_paragraph.py`: Generates the vector index for manual text.
- `build_faiss_table.py`: Generates the vector index for structured tables in manuals.
- `run_single_query.py`: Test utility for isolated RAG queries.
- `test_with_manual.py` / `test_with_fdrnmanual.py`: Advanced test scripts for cross-referencing telemetry with manuals.

### backend/chunking/
Preprocessing logic for manual documentation:
- `build_paragraph_chunks.py`: Parses PDF manuals to create searchable text segments.
- `build_tables.py`: Extracts and formats tabular data from manuals for vector indexing.
- `build_links.py`: Logic for linking manual sections to specific aircraft systems.

### backend/model_training/
Machine Learning pipeline for flight case classification:
- `train_fdr_flightcase_model.py`: Script to train the initial Random Forest classifier.
- `finetune_enhanced.py`: Script for refining the model on new, validated flight data.
- `predict_and_update_training.py`: Inference script that classifies incoming telemetry and updates the training pool.
- `fdr_flightcase_classifier.pkl`: The trained ML model file.
- `fdr_scaler.pkl`: StandardScaler artifact for normalizing input sensors.
- `combined_training_data.csv`: Unified dataset for model training.

### backend/historical/
Contains a vast library of historical flight records in `.jsonl` format (e.g., `AC_850_17-Feb-2025.jsonl`, `SQ_32_01-Feb-2025.jsonl`). These are used as reference cases for the RAG system to find similar patterns of failure.

---

## frontend/
A modern React application built with Vite and Tailwind CSS.

- `index.html`: Web entry point.
- `vite.config.js`: Configuration for the Vite build tool.
- `tailwind.config.js`: Custom styling tokens and design system configuration.
- `package.json`: Frontend dependency manifest.

### frontend/src/
The source code for the investigator interface:
- `main.jsx`: Initializes React and the DOM.
- `App.jsx`: Main application component with route definitions and provider wrappers.
- `App.css` / `index.css`: Global styles and animation definitions.

### frontend/src/pages/
- `Landing.jsx`: Premium entry screen for the "AeroInvestigator" platform.
- `Login.jsx` / `Register.jsx`: Multi-role authentication views.
- `InvestigationChat.jsx`: Interactive AI assistant for real-time data querying.
- `Investigation.jsx`: Detailed case view featuring flight telemetry analysis.
- `Upload.jsx`: Secure data ingestion portal with built-in data explorer.
- `Manuals.jsx`: Digital library for browsing and opening original aircraft documentation.
- `AdminDashboard.jsx`: System monitoring and user management console for authorities.
- `NotFound.jsx`: Error page for invalid routes.

### frontend/src/contexts/
- `AuthContext.jsx`: Handles global user authentication and role management.
- `InvestigationContext.jsx`: Persists active investigation states and chat histories across the session.
- `ThemeContext.jsx`: Manages dark/light mode preferences.

### frontend/src/hooks/
- `use-toast.js`: Custom hook for managing UI notifications and alerts.
- `use-mobile.js`: Responsiveness hook for detecting device scale.

### frontend/src/lib/
- `rag.js`: Frontend communication bridge for the RAG API.
- `utils.js`: Miscellaneous JavaScript helper functions.

### frontend/src/components/ui/
Contains 49+ atomic UI components including `button.jsx`, `card.jsx`, `dialog.jsx`, `chart.jsx`, `sidebar.jsx`, and many others designed for a consistent, premium aesthetic.

---

## database/
- `flight_rag_schema.sql`: The master SQL script defining the relational structure of the investigation vault.

## data/
The persistent storage directory (excluded from Git to maintain security and privacy):
- `flight_rag.db`: The live SQLite database.
- `B787-IRM-Manual.pdf`: Sample reference documentation.
- `manuals/`: Processed manual PDFs.
- `uploads/`: Repository for ingested investigator data.
