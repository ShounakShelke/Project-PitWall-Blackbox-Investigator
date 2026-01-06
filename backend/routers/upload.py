from fastapi import APIRouter, UploadFile, File, Depends, HTTPException
import sqlite3
import shutil
import json
import os
from pathlib import Path
from ..utils.db_init import init_db
from ..utils.storage import ingest_file

router = APIRouter(prefix="/uploads", tags=["upload"])

def get_db():
    conn = init_db()
    try:
        yield conn
    finally:
        conn.close()

@router.get("")
async def list_uploads(db: sqlite3.Connection = Depends(get_db)):
    db.row_factory = sqlite3.Row
    cursor = db.execute("SELECT id, filename, file_type, created_at, path FROM raw_files WHERE file_type IN ('json', 'jsonl', 'csv') ORDER BY created_at DESC")
    rows = cursor.fetchall()
    return [dict(row) for row in rows]

@router.post("")
async def upload_file(file: UploadFile = File(...), db: sqlite3.Connection = Depends(get_db)):
    root_dir = Path(__file__).resolve().parent.parent.parent
    upload_dir = root_dir / "data" / "uploads"
    upload_dir.mkdir(parents=True, exist_ok=True)
    
    file_path = upload_dir / file.filename
    with file_path.open("wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
        
    try:
        file_id = ingest_file(str(file_path), uploaded_by="authority", is_temporary=False)
        
        columns = []
        row_count = 0
        
        if file.filename.endswith('.csv'):
            import csv
            with open(file_path, "r", encoding="utf-8") as f:
                reader = csv.reader(f)
                columns = next(reader, [])
                row_count = sum(1 for _ in f) + 1
        elif file.filename.endswith('.json') or file.filename.endswith('.jsonl'):
            with open(file_path, "r", encoding="utf-8") as f:
                if file.filename.endswith('.json'):
                    data = json.load(f)
                    if isinstance(data, list):
                        row_count = len(data)
                        if row_count > 0: columns = list(data[0].keys())
                    elif isinstance(data, dict):
                        row_count = 1
                        columns = list(data.keys())
                else: # jsonl
                    for line in f:
                        if not row_count:
                            try:
                                columns = list(json.loads(line).keys())
                            except: pass
                        row_count += 1

        return {
            "id": file_id,
            "filename": file.filename, 
            "status": "uploaded", 
            "validation": {
                "status": "success",
                "columns": columns,
                "rowCount": row_count
            }
        }
    except Exception as e:
        print(f"Upload error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/{file_id}/content")
async def get_file_content(file_id: int, db: sqlite3.Connection = Depends(get_db)):
    db.row_factory = sqlite3.Row
    cursor = db.execute("SELECT filename, file_type, path FROM raw_files WHERE id = ?", (file_id,))
    row = cursor.fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="File not found")
    
    file_path = Path(row['path'])
    if not file_path.exists():
        raise HTTPException(status_code=404, detail="File not found on disk")
        
    try:
        if row['file_type'] == 'json':
            with open(file_path, "r", encoding="utf-8") as f:
                return json.load(f)
        elif row['file_type'] == 'jsonl':
            content = []
            with open(file_path, "r", encoding="utf-8") as f:
                for line in f:
                    content.append(json.loads(line))
            return content
        elif row['file_type'] == 'csv':
             import csv
             content = []
             with open(file_path, "r", encoding="utf-8") as f:
                 reader = csv.DictReader(f)
                 for i, row_data in enumerate(reader):
                     if i >= 100: break
                     content.append(row_data)
             return content
        else:
            return {"message": "Reading this file type is not supported yet in this view."}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error reading file: {str(e)}")
