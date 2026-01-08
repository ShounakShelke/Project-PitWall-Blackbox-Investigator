import pytesseract
from PIL import Image
from pathlib import Path
import sqlite3
import hashlib
from .db_init import init_db

def calculate_md5(file_path):
    hash_md5 = hashlib.md5()
    with open(file_path, "rb") as f:
        for chunk in iter(lambda: f.read(4096), b""):
            hash_md5.update(chunk)
    return hash_md5.hexdigest()

def extract_text_from_image(image_path: str):
    """
    Extracts text from an image using pytesseract.
    Also checks if the image is already tagged in the database.
    """
    path = Path(image_path)
    if not path.exists():
        return "Image not found."

    md5 = calculate_md5(image_path)
    
    # 1. Check database for existing tags
    conn = init_db()
    cursor = conn.cursor()
    cursor.execute("SELECT description FROM image_tags WHERE md5 = ?", (md5,))
    row = cursor.fetchone()
    
    if row:
        conn.close()
        return f"[DATABASE TAG]: {row[0]}"
    
    # 2. If no tag, use OCR
    try:
        text = pytesseract.image_to_string(Image.open(image_path))
        
        # Save or handle the results
        if text.strip():
            # Optionally cache the result in image_tags
            cursor.execute("INSERT OR IGNORE INTO image_tags (md5, tag_name, description) VALUES (?, ?, ?)", 
                         (md5, path.name, text.strip()))
            conn.commit()
            
        conn.close()
        return text.strip() if text.strip() else "No text detected in image."
    except Exception as e:
        conn.close()
        return f"OCR Error: {str(e)}"

def add_image_tag(md5: str, tag_name: str, description: str):
    """Manually add a tag for an image hash."""
    conn = init_db()
    conn.execute("INSERT OR REPLACE INTO image_tags (md5, tag_name, description) VALUES (?, ?, ?)",
                 (md5, tag_name, description))
    conn.commit()
    conn.close()
