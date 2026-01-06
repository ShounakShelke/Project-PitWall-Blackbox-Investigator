import sqlite3
from backend.utils.db_init import DEFAULT_DB_PATH

def check():
    print(f"Checking DB at: {DEFAULT_DB_PATH}")
    conn = sqlite3.connect(DEFAULT_DB_PATH)
    cursor = conn.cursor()
    
    tables = cursor.execute("SELECT name FROM sqlite_master WHERE type='table'").fetchall()
    for table in tables:
        tname = table[0]
        count = cursor.execute(f"SELECT COUNT(*) FROM {tname}").fetchone()[0]
        print(f"Table {tname:20}: {count} rows")
        if count > 0:
            cols = [d[0] for d in cursor.execute(f"SELECT * FROM {tname} LIMIT 0").description]
            row = cursor.execute(f"SELECT * FROM {tname} LIMIT 1").fetchone()
            print(f"  Sample: {dict(zip(cols, row))}")
    
    conn.close()

if __name__ == "__main__":
    check()
