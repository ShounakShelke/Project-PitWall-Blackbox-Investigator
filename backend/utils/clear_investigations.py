
import sqlite3
import os

DB_PATH = os.path.join(os.getcwd(), 'backend', 'data', 'flight_rag.db')

def clear_db():
    print(f"Connecting to database at {DB_PATH}")
    try:
        conn = sqlite3.connect(DB_PATH)
        c = conn.cursor()
        
        print("Clearing 'investigations' table...")
        c.execute("DELETE FROM investigations")
        
        print("Clearing 'investigation_chats' table...")
        c.execute("DELETE FROM investigation_chats")
        
        # Optional: Clear files if you want a deeper clean, but user only asked for investigations
        # c.execute("DELETE FROM raw_files")
        
        conn.commit()
        conn.close()
        print("✅ Database cleared successfully.")
    except Exception as e:
        print(f"❌ Error clearing data: {e}")

if __name__ == "__main__":
    clear_db()
