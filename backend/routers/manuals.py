from fastapi import APIRouter, UploadFile, File, HTTPException, Depends, Form
from typing import Optional
import shutil
import sqlite3
import uuid
from pathlib import Path
from ..utils.db_init import init_db

router = APIRouter(prefix="/manuals", tags=["manuals"])

# Path to the data directory in root
DATA_DIR = Path(__file__).resolve().parent.parent.parent / "data"

def get_db():
    conn = init_db()
    try:
        yield conn
    finally:
        conn.close()

@router.get("")
async def list_manuals(db: sqlite3.Connection = Depends(get_db)):
    db.row_factory = sqlite3.Row
    # Match schema column names
    cursor = db.execute("SELECT * FROM raw_files WHERE file_type = 'manual' ORDER BY created_at DESC")
    rows = cursor.fetchall()
    return [dict(row) for row in rows]

@router.post("/upload")
async def upload_manual(
    file: UploadFile = File(...), 
    aircraft_type: str = Form("General"),
    db: sqlite3.Connection = Depends(get_db)
):
    file_id = f"man-{uuid.uuid4()}"
    file_extension = Path(file.filename).suffix
    
    # Ensure data dir exists
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    
    file_path = DATA_DIR / file.filename
    
    try:
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
            
        # Add to raw_files
        cursor = db.execute(
            """INSERT INTO raw_files (filename, file_type, path, created_at) 
               VALUES (?, ?, ?, datetime('now'))""",
            (file.filename, "manual", str(file_path))
        )
        raw_file_id = cursor.lastrowid
        
        try:
            db.execute(
                """INSERT INTO manuals (raw_file_id, title, vendor, created_at) 
                   VALUES (?, ?, ?, datetime('now'))""",
                (raw_file_id, file.filename, aircraft_type)
            )
        except sqlite3.OperationalError as e:
            print(f"Manuals table error: {e}")
            pass
            
        db.commit()
        
        return {
            "success": True, 
            "id": raw_file_id, 
            "filename": file.filename,
            "aircraft_type": aircraft_type
        }
    except Exception as e:
        print(f"Upload error: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to upload manual: {str(e)}")

@router.delete("/{manual_id}")
async def delete_manual(manual_id: int, db: sqlite3.Connection = Depends(get_db)):
    # Get file path
    cursor = db.execute("SELECT path FROM raw_files WHERE id = ? AND file_type = 'manual'", (manual_id,))
    row = cursor.fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Manual not found")
    
    file_path = Path(row[0])
    
    try:
        # Delete from disk
        if file_path.exists():
            file_path.unlink()
            
        # Delete from DB
        db.execute("DELETE FROM manuals WHERE raw_file_id = ?", (manual_id,))
        db.execute("DELETE FROM raw_files WHERE id = ?", (manual_id,))
        db.commit()
        
        return {"success": True}
    except Exception as e:
        print(f"Delete error: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to delete manual: {str(e)}")

