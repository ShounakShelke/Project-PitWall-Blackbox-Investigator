from fastapi import APIRouter, HTTPException, Depends
import sqlite3
from ..utils.db_init import init_db

router = APIRouter(prefix="/admin", tags=["admin"])

def get_db():
    conn = init_db()
    try:
        yield conn
    finally:
        conn.close()

@router.get("/users")
async def list_users(status: str = None, db: sqlite3.Connection = Depends(get_db)):
    db.row_factory = sqlite3.Row
    query = "SELECT user_id, email, role, name, organization, status, created_at FROM users"
    params = []
    if status:
        query += " WHERE status = ?"
        params.append(status)
    
    cursor = db.execute(query, params)
    rows = cursor.fetchall()
    return [dict(row) for row in rows]

@router.post("/users/{user_id}/{action}")
async def approve_reject_user(user_id: str, action: str, db: sqlite3.Connection = Depends(get_db)):
    if action not in ["approve", "reject"]:
        raise HTTPException(status_code=400, detail="Invalid action")
    
    # If reject, we might want to delete or just mark rejected
    new_status = "active" if action == "approve" else "rejected"
    
    cursor = db.execute("UPDATE users SET status = ? WHERE user_id = ?", (new_status, user_id))
    db.commit()
    
    if cursor.rowcount == 0:
        raise HTTPException(status_code=404, detail="User not found")
        
    return {"success": True, "status": new_status, "user_id": user_id}
