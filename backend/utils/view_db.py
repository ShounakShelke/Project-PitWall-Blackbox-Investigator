import sqlite3
import sys
import pandas as pd
from pathlib import Path

# Path to the database
DB_PATH = Path(__file__).resolve().parent.parent / "data" / "flight_rag.db"

def view_database():
    """
    Connects to the SQLite database and prints the schema and top 5 rows of each table using Pandas.
    """
    if not DB_PATH.exists():
        print(f"Database not found at: {DB_PATH}")
        return

    print(f"Connecting to database: {DB_PATH}\n")
    
    try:
        conn = sqlite3.connect(DB_PATH)
        
        # Get list of tables
        cursor = conn.cursor()
        cursor.execute("SELECT name FROM sqlite_master WHERE type='table';")
        tables = [row[0] for row in cursor.fetchall()]
        
        if not tables:
            print("No tables found in the database.")
            return

        # Configure pandas display
        pd.set_option('display.max_columns', None)
        pd.set_option('display.width', 1000)
        pd.set_option('display.max_colwidth', 50)

        for table in tables:
            print(f"=== Table: {table} ===")
            
            # Read data
            df = pd.read_sql_query(f"SELECT * FROM {table} LIMIT 5", conn)
            
            if df.empty:
                print("(Empty table)\n")
                continue
            
            # Sanitizing BLOB/Binary columns for display
            for col in df.columns:
                # If column name suggests binary or type is bytes
                if "blob" in col.lower() or "raw" in col.lower():
                    df[col] = "<BINARY/LARGE DATA>"
            
            print(df.to_string(index=False))
            print("\n" + "-"*80 + "\n")
            
        conn.close()

    except Exception as e:
        print(f"Error viewing database: {e}")

if __name__ == "__main__":
    view_database()
