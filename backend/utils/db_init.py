"""
Database Initialization Utility for Flight RAG System
=====================================================

Usage:
    from utils.db_init import init_db, ensure_schema
    
    conn = init_db("data/flight_rag.db")
    ensure_schema(conn)
"""

import sqlite3
from pathlib import Path

# Default database path (Unified at backend/data/)
DEFAULT_DB_PATH = Path(__file__).resolve().parent.parent / "data" / "flight_rag.db"

# Performance PRAGMAs
PRAGMAS = [
    "PRAGMA journal_mode=WAL",
    "PRAGMA synchronous=NORMAL", 
    "PRAGMA cache_size=10000",
    "PRAGMA foreign_keys=ON",
]


def init_db(db_path: str = None, timeout: int = 30) -> sqlite3.Connection:
    """
    Initialize database connection with performance PRAGMAs.
    
    Args:
        db_path: Path to SQLite database (default: data/flight_rag.db)
        timeout: Connection timeout in seconds
        
    Returns:
        sqlite3.Connection with PRAGMAs applied
    """
    if db_path is None:
        db_path = str(DEFAULT_DB_PATH)
    
    # Ensure parent directory exists
    Path(db_path).parent.mkdir(parents=True, exist_ok=True)
    
    conn = sqlite3.connect(db_path, timeout=timeout, check_same_thread=False)
    conn.row_factory = sqlite3.Row  # Enable column access by name
    
    # Apply performance PRAGMAs
    for pragma in PRAGMAS:
        conn.execute(pragma)
    
    return conn


def ensure_schema(conn: sqlite3.Connection) -> None:
    """
    Create all tables if they don't exist.
    
    Args:
        conn: Active database connection
    """
    schema_path = Path(__file__).resolve().parent.parent.parent / "database" / "flight_rag_schema.sql"
    
    if schema_path.exists():
        schema_sql = schema_path.read_text(encoding="utf-8")
        conn.executescript(schema_sql)
    else:
        # Inline minimal schema if file not found
        conn.executescript(MINIMAL_SCHEMA)
    
    conn.commit()
    seed_users(conn)
    preload_default_manuals(conn)

def seed_users(conn: sqlite3.Connection) -> None:
    """Seed default demo users if they don't exist, and ensure they have hashed passwords."""
    import bcrypt
    
    def hash_pwd(pwd):
        return bcrypt.hashpw(pwd.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

    users = [
        ("auth-001", "admin@aeroinvestigator.gov", "admin123", "admin", "ADMIN011", "AeroInvestigator HQ", "active"),
        ("auth-002", "investigator@ntsb.gov", "ntsb123", "authority", "USER016", "NTSB (USA)", "active")
    ]
    
    for uid, email, pwd, role, name, org, status in users:
        cursor = conn.execute("SELECT password_hash FROM users WHERE email = ?", (email,))
        row = cursor.fetchone()
        
        needs_update = False
        if row:
            stored_hash = row[0]
            # Check if password is not a valid bcrypt hash
            if not (stored_hash.startswith("$2") and len(stored_hash) >= 59):
                needs_update = True
        else:
            needs_update = True

        if needs_update:
            new_hash = hash_pwd(pwd)
            if row:
                conn.execute("UPDATE users SET password_hash = ? WHERE email = ?", (new_hash, email))
                print(f"Updated user {email} to valid hashed password.")
            else:
                try:
                    conn.execute(
                        "INSERT INTO users (user_id, email, password_hash, role, name, organization, status) VALUES (?, ?, ?, ?, ?, ?, ?)",
                        (uid, email, new_hash, role, name, org, status)
                    )
                    print(f"Seeded user {email}")
                except sqlite3.IntegrityError:
                    pass
    conn.commit()


def preload_default_manuals(conn: sqlite3.Connection) -> None:
    """
    Preload default aircraft manuals from the data directory.
    These manuals are available for all admin users.
    """
    DATA_DIR = Path(__file__).resolve().parent.parent.parent / "data"
    
    # Supported manual file extensions
    MANUAL_EXTENSIONS = ['.pdf', '.txt', '.md']
    
    if not DATA_DIR.exists():
        print("Data directory doesn't exist, skipping manual preload")
        return
    
    for file_path in DATA_DIR.iterdir():
        if file_path.is_file() and file_path.suffix.lower() in MANUAL_EXTENSIONS:
            # Check if already registered
            cursor = conn.execute(
                "SELECT id FROM raw_files WHERE filename = ? AND file_type = 'manual'",
                (file_path.name,)
            )
            if cursor.fetchone():
                continue  # Already registered
            
            try:
                # Register the manual in raw_files
                cursor = conn.execute(
                    """INSERT INTO raw_files (filename, file_type, path, created_at, uploaded_by) 
                       VALUES (?, 'manual', ?, datetime('now'), 'system')""",
                    (file_path.name, str(file_path))
                )
                raw_file_id = cursor.lastrowid
                
                # Also register in manuals table
                try:
                    conn.execute(
                        """INSERT INTO manuals (raw_file_id, title, vendor, created_at) 
                           VALUES (?, ?, 'Preloaded', datetime('now'))""",
                        (raw_file_id, file_path.stem)
                    )
                except sqlite3.OperationalError as e:
                    print(f"Manuals table issue: {e}")
                
                conn.commit()
                print(f"Preloaded manual: {file_path.name}")
            except Exception as e:
                print(f"Failed to preload manual {file_path.name}: {e}")


def check_pragma_status(conn: sqlite3.Connection) -> dict:
    """
    Check current PRAGMA settings.
    
    Returns:
        Dictionary of PRAGMA names and their values
    """
    pragmas_to_check = [
        "journal_mode",
        "synchronous", 
        "cache_size",
        "foreign_keys",
    ]
    
    status = {}
    for pragma in pragmas_to_check:
        result = conn.execute(f"PRAGMA {pragma}").fetchone()
        status[pragma] = result[0] if result else None
    
    return status


def get_table_stats(conn: sqlite3.Connection) -> dict:
    """
    Get row counts for all tables.
    
    Returns:
        Dictionary of table names and row counts
    """
    tables = [
        "raw_files",
        "manuals", 
        "chunks",
        "faiss_indexes",
        "flights",
        "artifacts",
    ]
    
    stats = {}
    for table in tables:
        try:
            result = conn.execute(f"SELECT COUNT(*) FROM {table}").fetchone()
            stats[table] = result[0]
        except sqlite3.OperationalError:
            stats[table] = None  # Table doesn't exist
    
    return stats


# Inline minimal schema (fallback if schema file not found)
MINIMAL_SCHEMA = """
CREATE TABLE IF NOT EXISTS raw_files (
    id INTEGER PRIMARY KEY,
    filename TEXT NOT NULL,
    file_type TEXT NOT NULL,
    path TEXT,
    blob BLOB,
    md5 TEXT,
    uploaded_by TEXT,
    created_at TEXT DEFAULT (datetime('now')),
    temporary INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS manuals (
    manual_id INTEGER PRIMARY KEY,
    raw_file_id INTEGER REFERENCES raw_files(id),
    title TEXT,
    vendor TEXT,
    version TEXT,
    pages INTEGER,
    stored_on_disk INTEGER DEFAULT 1,
    created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS chunks (
    chunk_id INTEGER PRIMARY KEY,
    manual_id INTEGER REFERENCES manuals(manual_id),
    content TEXT NOT NULL,
    start_page INTEGER,
    end_page INTEGER,
    vector_id INTEGER,
    created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS faiss_indexes (
    index_id INTEGER PRIMARY KEY,
    name TEXT UNIQUE NOT NULL,
    path TEXT NOT NULL,
    dimension INTEGER,
    num_vectors INTEGER,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS flights (
    flight_id INTEGER PRIMARY KEY,
    flight_number TEXT,
    date_utc TEXT,
    route TEXT,
    raw_json BLOB,
    classification TEXT,
    confidence REAL,
    created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS artifacts (
    artifact_id INTEGER PRIMARY KEY,
    name TEXT NOT NULL,
    type TEXT NOT NULL,
    path TEXT NOT NULL,
    md5 TEXT,
    lifecycle TEXT DEFAULT 'permanent',
    description TEXT,
    created_at TEXT DEFAULT (datetime('now'))
);
"""


if __name__ == "__main__":
    # Quick test / initialization
    print("Initializing Flight RAG database...")
    
    conn = init_db()
    ensure_schema(conn)
    
    print("\nPRAGMA status:")
    for k, v in check_pragma_status(conn).items():
        print(f"  {k}: {v}")
    
    print("\nTable stats:")
    for k, v in get_table_stats(conn).items():
        status = v if v is not None else "(not created)"
        print(f"  {k}: {status} rows")
    
    conn.close()
    print("\nDatabase ready!")
