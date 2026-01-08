-- =============================================================================
-- FLIGHT RAG SQLITE SCHEMA
-- Minimal & practical schema for LLAMA_TUT project
-- =============================================================================

-- Performance PRAGMAs (run when opening DB)
PRAGMA journal_mode=WAL;
PRAGMA synchronous=NORMAL;
PRAGMA foreign_keys=ON;
PRAGMA cache_size=10000;

-- =============================================================================
-- RAW FILES TABLE
-- Stores all uploaded files (PDFs, JSON, JSONL) as BLOBs + metadata
-- =============================================================================
CREATE TABLE IF NOT EXISTS raw_files (
    id INTEGER PRIMARY KEY,
    filename TEXT NOT NULL,
    file_type TEXT NOT NULL,          -- pdf, json, jsonl
    path TEXT,                        -- disk path (e.g., data/manuals/file.pdf)
    blob BLOB,                        -- stored copy of file
    md5 TEXT,                         -- checksum for integrity
    uploaded_by TEXT,
    created_at TEXT DEFAULT (datetime('now')),
    temporary INTEGER DEFAULT 0       -- 0=permanent, 1=temporary (cleanup eligible)
);

CREATE INDEX IF NOT EXISTS idx_raw_files_filename ON raw_files(filename);
CREATE INDEX IF NOT EXISTS idx_raw_files_temporary ON raw_files(temporary);

-- =============================================================================
-- MANUALS TABLE
-- References PDFs stored in raw_files; additional manual-specific metadata
-- =============================================================================
CREATE TABLE IF NOT EXISTS manuals (
    manual_id INTEGER PRIMARY KEY,
    raw_file_id INTEGER REFERENCES raw_files(id) ON DELETE SET NULL,
    title TEXT,
    vendor TEXT,
    version TEXT,
    pages INTEGER,
    stored_on_disk INTEGER DEFAULT 1,  -- 1 if also saved to data/manuals/
    created_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_manuals_title ON manuals(title);

-- =============================================================================
-- CHUNKS TABLE
-- Manual chunks with vector references (vectors stored in FAISS, not here)
-- =============================================================================
CREATE TABLE IF NOT EXISTS chunks (
    chunk_id INTEGER PRIMARY KEY,
    manual_id INTEGER REFERENCES manuals(manual_id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    start_page INTEGER,
    end_page INTEGER,
    vector_id INTEGER,                 -- link to FAISS vector index position
    created_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_chunks_manual ON chunks(manual_id);
CREATE INDEX IF NOT EXISTS idx_chunks_vector ON chunks(vector_id);

-- =============================================================================
-- FAISS INDEXES TABLE
-- Registry of all FAISS index files
-- =============================================================================
CREATE TABLE IF NOT EXISTS faiss_indexes (
    index_id INTEGER PRIMARY KEY,
    name TEXT UNIQUE NOT NULL,         -- e.g., 'manual_index', 'fdr_index'
    path TEXT NOT NULL,                -- e.g., rag_index/index.faiss
    dimension INTEGER,                 -- vector dimension (e.g., 768)
    num_vectors INTEGER,               -- total vectors in index
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
);

-- =============================================================================
-- FLIGHTS TABLE
-- Historical flight records with classification results
-- =============================================================================
CREATE TABLE IF NOT EXISTS flights (
    flight_id INTEGER PRIMARY KEY,
    flight_number TEXT,
    date_utc TEXT,                     -- YYYY-MM-DD format
    route TEXT,                        -- e.g., "JFK->LAX"
    raw_json BLOB,                     -- original FDR data
    classification TEXT,               -- model prediction
    confidence REAL,                   -- 0.0 to 1.0
    created_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_flights_date ON flights(date_utc);
CREATE INDEX IF NOT EXISTS idx_flights_classification ON flights(classification);

-- =============================================================================
-- ARTIFACTS TABLE
-- Model artifacts, training outputs, vectors with lifecycle management
-- =============================================================================
CREATE TABLE IF NOT EXISTS artifacts (
    artifact_id INTEGER PRIMARY KEY,
    name TEXT NOT NULL,
    type TEXT NOT NULL,                -- csv, pkl, vectors, model
    path TEXT NOT NULL,
    md5 TEXT,
    lifecycle TEXT DEFAULT 'permanent', -- 'temporary' or 'permanent'
    description TEXT,
    created_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_artifacts_lifecycle ON artifacts(lifecycle);
CREATE INDEX IF NOT EXISTS idx_artifacts_type ON artifacts(type);

-- =============================================================================
-- QUERY LOG TABLE (optional - for debugging/audit)
-- =============================================================================
CREATE TABLE IF NOT EXISTS query_log (
    log_id INTEGER PRIMARY KEY,
    query_text TEXT,
    sources TEXT,                      -- JSON array of source IDs
    confidence REAL,
    action TEXT,
    created_at TEXT DEFAULT (datetime('now'))
);

-- =============================================================================
-- VIEWS FOR COMMON QUERIES
-- =============================================================================

-- Cleanup eligible files (temporary=1)
CREATE VIEW IF NOT EXISTS v_cleanup_candidates AS
SELECT 
    rf.id,
    rf.filename,
    rf.file_type,
    rf.path,
    rf.created_at,
    'raw_file' AS source_table
FROM raw_files rf WHERE rf.temporary = 1
UNION ALL
SELECT 
    a.artifact_id AS id,
    a.name AS filename,
    a.type AS file_type,
    a.path,
    a.created_at,
    'artifact' AS source_table
FROM artifacts a WHERE a.lifecycle = 'temporary';

-- Manual with chunk counts
CREATE VIEW IF NOT EXISTS v_manual_stats AS
SELECT 
    m.manual_id,
    m.title,
    m.vendor,
    m.pages,
    COUNT(c.chunk_id) AS chunk_count,
    m.created_at
FROM manuals m
LEFT JOIN chunks c ON m.manual_id = c.manual_id
GROUP BY m.manual_id;

-- =============================================================================
-- USERS TABLE
-- Authentication and User Management
-- =============================================================================
CREATE TABLE IF NOT EXISTS users (
    user_id TEXT PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL,
    name TEXT,
    organization TEXT,
    status TEXT DEFAULT 'pending',
    created_at TEXT DEFAULT (datetime('now'))
);

-- =============================================================================
-- INVESTIGATIONS TABLE
-- Case management for flight anomalies
-- =============================================================================
CREATE TABLE IF NOT EXISTS investigations (
    investigation_id TEXT PRIMARY KEY,
    title TEXT,
    flight_id TEXT,
    user_id TEXT REFERENCES users(user_id),
    status TEXT DEFAULT 'active',
    aircraft_type TEXT,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
);

-- =============================================================================
-- INVESTIGATION CHATS TABLE
-- Chat history for investigations
-- =============================================================================
CREATE TABLE IF NOT EXISTS investigation_chats (
    message_id INTEGER PRIMARY KEY,
    investigation_id TEXT REFERENCES investigations(investigation_id) ON DELETE CASCADE,
    sender_type TEXT,
    content TEXT,
    timestamp TEXT DEFAULT (datetime('now'))
);

-- =============================================================================
-- IMAGES TABLE
-- Stores uploaded images (telemetry screenshots, cockpit photos, etc.)
-- =============================================================================
CREATE TABLE IF NOT EXISTS images (
    id INTEGER PRIMARY KEY,
    filename TEXT NOT NULL,
    path TEXT,                        -- disk path
    blob BLOB,                        -- stored copy of file
    md5 TEXT,                         -- checksum
    description TEXT,                 -- manual description/tag
    uploaded_by TEXT,
    created_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_images_md5 ON images(md5);

-- =============================================================================
-- IMAGE TAGS TABLE
-- Knowledge base for image recognition (map hashes to descriptions)
-- =============================================================================
CREATE TABLE IF NOT EXISTS image_tags (
    tag_id INTEGER PRIMARY KEY,
    md5 TEXT REFERENCES images(md5),
    tag_name TEXT,
    description TEXT
);

CREATE INDEX IF NOT EXISTS idx_image_tags_md5 ON image_tags(md5);

