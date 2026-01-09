from fastapi import APIRouter, UploadFile, File, Depends, HTTPException, BackgroundTasks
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
async def upload_file(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    investigation_id: str = None, 
    db: sqlite3.Connection = Depends(get_db)
):
    from ..utils.analysis import analyze_fdr_file
    
    root_dir = Path(__file__).resolve().parent.parent
    upload_dir = root_dir / "FDR_input"
    upload_dir.mkdir(parents=True, exist_ok=True)
    
    file_path = upload_dir / file.filename
    with file_path.open("wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
        
    try:
        # 1. Ingest metadata and blob
        file_id = ingest_file(str(file_path), uploaded_by="authority", is_temporary=False)
        
        # 2. Update investigation if provided
        if investigation_id:
            # We use the filename without extension as the flight_id for the investigation reference
            flight_ref = file.filename.split('.')[0]
            db.execute(
                "UPDATE investigations SET flight_id = ? WHERE investigation_id = ?",
                (flight_ref, investigation_id)
            )
            db.commit()
        
        # 2. Trigger automated analysis in background
        if file.filename.endswith(('.json', '.jsonl')):
            # We run it in the background to respond to the UI immediately
            background_tasks.add_task(analyze_fdr_file, str(file_path))
        
        columns = []
        row_count = 0
        
        # Quick validation/metadata extraction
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
                    for idx, line in enumerate(f):
                        if idx == 0:
                            try:
                                columns = list(json.loads(line).keys())
                            except: pass
                        row_count += 1

        return {
            "id": file_id,
            "filename": file.filename, 
            "status": "processing", # Notify UI that analysis is queued
            "validation": {
                "status": "success",
                "columns": columns[:15], # Limit columns for UI display
                "rowCount": row_count,
                "warnings": [] # Added to prevent frontend crashes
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
                     if i >= 50000: break # Increased limit for larger preview
                     content.append(row_data)
             return content
        else:
            return {"message": "Reading this file type is not supported yet in this view."}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error reading file: {str(e)}")
@router.post("/image")
async def upload_image(
    file: UploadFile = File(...),
    db: sqlite3.Connection = Depends(get_db)
):
    """
    Upload an image, run OCR, and store metadata.
    """
    from ..utils.ocr import extract_text_from_image, calculate_md5
    
    # Store images in data/images
    root_dir = Path(__file__).resolve().parent.parent.parent
    image_dir = root_dir / "data" / "images"
    image_dir.mkdir(parents=True, exist_ok=True)
    
    file_path = image_dir / file.filename
    with file_path.open("wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
        
    md5 = calculate_md5(str(file_path))
    
    # Run OCR (this might take a second, consider background task if slow)
    extracted_text = extract_text_from_image(str(file_path))
    
    # Save to images table metadata
    db.execute(
        "INSERT INTO images (filename, path, md5, description) VALUES (?, ?, ?, ?)",
        (file.filename, f"images/{file.filename}", md5, extracted_text)
    )
    db.commit()
    
    return {
        "filename": file.filename,
        "extracted_text": extracted_text,
        "md5": md5,
        "url": f"/data/images/{file.filename}"
    }

@router.post("/image/tag")
async def tag_image(
    data: dict,
    db: sqlite3.Connection = Depends(get_db)
):
    """
    Manually tag an image.
    Expects: md5, tag_name, description
    """
    from ..utils.ocr import add_image_tag

    md5 = data.get("md5")
    tag_name = data.get("tag_name")
    description = data.get("description")

    if not md5:
        raise HTTPException(status_code=400, detail="MD5 hash required")

    add_image_tag(md5, tag_name, description)
    return {"message": "Image tagged successfully"}

@router.delete("")
async def clear_all_uploads(db: sqlite3.Connection = Depends(get_db)):
    """
    Clear all upload history (delete all records from raw_files table for json/jsonl/csv files and associated investigations).
    """
    try:
        # Get all flight_ids from uploads before deleting
        cursor = db.execute("SELECT filename FROM raw_files WHERE file_type IN ('json', 'jsonl', 'csv')")
        filenames = cursor.fetchall()
        flight_ids = [filename[0].split('.')[0] if '.' in filename[0] else filename[0] for filename in filenames]

        # Delete associated investigations
        if flight_ids:
            placeholders = ','.join('?' * len(flight_ids))
            db.execute(f"DELETE FROM investigations WHERE flight_id IN ({placeholders})", flight_ids)
            db.commit()

        # Delete files from filesystem first
        cursor = db.execute("SELECT path FROM raw_files WHERE file_type IN ('json', 'jsonl', 'csv')")
        file_paths = cursor.fetchall()

        for (path,) in file_paths:
            try:
                if os.path.exists(path):
                    os.remove(path)
            except Exception as e:
                print(f"Error deleting file {path}: {e}")

        # Delete records from database
        db.execute("DELETE FROM raw_files WHERE file_type IN ('json', 'jsonl', 'csv')")
        db.commit()

        return {"message": "All upload history and associated investigations cleared successfully"}
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Error clearing upload history: {str(e)}")

@router.delete("/{file_id}")
async def delete_upload(file_id: int, db: sqlite3.Connection = Depends(get_db)):
    """
    Delete a specific upload by ID and associated investigations.
    """
    try:
        # Get file info before deleting record
        cursor = db.execute("SELECT path, filename FROM raw_files WHERE id = ?", (file_id,))
        row = cursor.fetchone()

        if row:
            file_path, filename = row
            # Extract flight_id from filename (remove extension)
            flight_id = filename.split('.')[0] if '.' in filename else filename

            # Delete associated investigations
            db.execute("DELETE FROM investigations WHERE flight_id = ?", (flight_id,))
            db.commit()

            # Delete file from filesystem
            try:
                if os.path.exists(file_path):
                    os.remove(file_path)
            except Exception as e:
                print(f"Error deleting file {file_path}: {e}")

            # Delete record from database
            db.execute("DELETE FROM raw_files WHERE id = ?", (file_id,))
            db.commit()

            return {"message": f"Upload {file_id} and associated investigations deleted successfully"}
        else:
            raise HTTPException(status_code=404, detail="Upload not found")
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Error deleting upload: {str(e)}")
