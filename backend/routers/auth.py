from fastapi import APIRouter, HTTPException, Depends
import sqlite3
import uuid
import bcrypt
from ..schemas import UserRegister, UserLogin
from ..utils.db_init import init_db

router = APIRouter(prefix="/auth", tags=["auth"])

def hash_password(password: str) -> str:
    pwd_bytes = password.encode('utf-8')
    salt = bcrypt.gensalt()
    hashed = bcrypt.hashpw(pwd_bytes, salt)
    return hashed.decode('utf-8')

def verify_password(plain_password: str, hashed_password: str) -> bool:
    password_byte_enc = plain_password.encode('utf-8')
    hashed_password_byte_enc = hashed_password.encode('utf-8')
    return bcrypt.checkpw(password_byte_enc, hashed_password_byte_enc)

def get_db():
    conn = init_db()
    try:
        yield conn
    finally:
        conn.close()

@router.post("/register")
async def register(user: UserRegister, db: sqlite3.Connection = Depends(get_db)):
    cursor = db.execute("SELECT user_id FROM users WHERE email = ?", (user.email,))
    if cursor.fetchone():
        raise HTTPException(status_code=400, detail="Email already registered")
    
    hashed_pwd = hash_password(user.password)
    user_id = f"auth-{uuid.uuid4()}"
    db.execute(
        "INSERT INTO users (user_id, email, password_hash, role, name, organization, status) VALUES (?, ?, ?, ?, ?, ?, ?)",
        (user_id, user.email, hashed_pwd, user.role, user.name, user.organization, "pending")
    )
    db.commit()
    return {"success": True, "user_id": user_id}

@router.post("/login")
async def login(creds: UserLogin, db: sqlite3.Connection = Depends(get_db)):
    db.row_factory = sqlite3.Row
    cursor = db.execute("SELECT * FROM users WHERE email = ?", (creds.email,))
    user = cursor.fetchone()
    
    if not user or not verify_password(creds.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    return {
        "success": True,
        "user": {
            "id": user["user_id"],
            "email": user["email"],
            "role": user["role"],
            "name": user["name"],
            "organization": user["organization"],
            "status": user["status"]
        }
    }
