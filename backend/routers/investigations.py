from fastapi import APIRouter, HTTPException, Depends
import sqlite3
import uuid
import sys
from pathlib import Path
from ..schemas import InvestigationCreate, MessageCreate
from ..utils.db_init import init_db

try:
    from ..rag.query import retrieve_all, build_context, call_ollama
    RAG_AVAILABLE = True
except ImportError:
    try:
        sys.path.append(str(Path(__file__).resolve().parent.parent))
        from rag.query import retrieve_all, build_context, call_ollama
        RAG_AVAILABLE = True
    except Exception as e:
        print(f"Warning: RAG module could not be loaded in router: {e}")
        RAG_AVAILABLE = False
except Exception as e:
     print(f"Warning: RAG module could not be loaded: {e}")
     RAG_AVAILABLE = False

router = APIRouter(prefix="/investigations", tags=["investigations"])

def get_db():
    conn = init_db()
    try:
        yield conn
    finally:
        conn.close()

@router.get("")
async def list_investigations(user_id: str, db: sqlite3.Connection = Depends(get_db)):
    db.row_factory = sqlite3.Row
    cursor = db.execute("SELECT * FROM investigations WHERE user_id = ? ORDER BY created_at DESC", (user_id,))
    rows = cursor.fetchall()
    return [dict(row) for row in rows]

@router.post("")
async def create_investigation(inv: InvestigationCreate, db: sqlite3.Connection = Depends(get_db)):
    inv_id = f"inv-{uuid.uuid4()}"
    db.execute(
        "INSERT INTO investigations (investigation_id, title, flight_id, user_id, aircraft_type) VALUES (?, ?, ?, ?, ?)",
        (inv_id, inv.title, inv.flight_id, inv.user_id, inv.aircraft_type)
    )
    

    db.execute(
        "INSERT INTO investigation_chats (investigation_id, sender_type, content) VALUES (?, ?, ?)",
        (inv_id, "system", f"Investigation started for {inv.title}")
    )
    
    db.commit()
    return {"id": inv_id, "status": "active"}

@router.get("/{inv_id}/messages")
async def get_messages(inv_id: str, db: sqlite3.Connection = Depends(get_db)):
    db.row_factory = sqlite3.Row
    cursor = db.execute("SELECT * FROM investigation_chats WHERE investigation_id = ? ORDER BY timestamp ASC", (inv_id,))
    rows = cursor.fetchall()
    return [dict(row) for row in rows]

@router.post("/{inv_id}/chat")
async def chat(inv_id: str, message: MessageCreate, db: sqlite3.Connection = Depends(get_db)):
    # Save user message
    db.execute(
        "INSERT INTO investigation_chats (investigation_id, sender_type, content) VALUES (?, ?, ?)",
        (inv_id, message.sender_type, message.content)
    )
    db.commit()
    
    if not RAG_AVAILABLE:
        response_text = "RAG System Unavailable."
        db.execute(
            "INSERT INTO investigation_chats (investigation_id, sender_type, content) VALUES (?, ?, ?)",
            (inv_id, "assistant", response_text)
        )
        db.commit()
        return {"response": response_text}

    # Use RAG to generate response
    try:
        import json
        paras, tables, fdrs = retrieve_all(message.content)
        if not paras and not tables and not fdrs:
             response_data = {
                 "answer": "No specific evidence found in manuals or historic flights. I cannot provide a verified answer.",
                 "conclusion": "INSUFFICIENT EVIDENCE",
                 "sources": [],
                 "confidence": 0.0
             }
        else:
            context = build_context(paras, tables, fdrs)
            response_text = call_ollama(context, message.content)
            try:
                response_data = json.loads(response_text)
            except:
                response_data = {
                    "answer": response_text,
                    "conclusion": "Analysis generated",
                    "sources": [],
                    "confidence": 0.5
                }
            
        # Save assistant message
        db.execute(
            "INSERT INTO investigation_chats (investigation_id, sender_type, content) VALUES (?, ?, ?)",
            (inv_id, "assistant", json.dumps(response_data))
        )
        db.commit()
        
        return {"response": response_data}
        
    except Exception as e:
        print(f"Error generating RAG response: {e}")
        error_msg = "An error occurred while processing your request."
        db.execute(
            "INSERT INTO investigation_chats (investigation_id, sender_type, content) VALUES (?, ?, ?)",
            (inv_id, "assistant", error_msg)
        )
        db.commit()
        return {"response": error_msg}
@router.get("/{inv_id}/analysis")
async def get_analysis(inv_id: str, db: sqlite3.Connection = Depends(get_db)):
    db.row_factory = sqlite3.Row
    cursor = db.execute("SELECT * FROM investigations WHERE investigation_id = ?", (inv_id,))
    inv = cursor.fetchone()
    
    if not inv:
        raise HTTPException(status_code=404, detail="Investigation not found")
        
    # In a real system, we would run a script to analyze the FDR data 
    # linked to this flight_id and generate these results.
    # For now, we return detailed results that the frontend expects.
    
    anomalies = [
        {
            "id": 1,
            "type": "STALL_WARNING",
            "label": "Stall Warning",
            "confidence": 94,
            "startTime": "11:14:25",
            "endTime": "11:14:43",
            "startIndex": 25,
            "endIndex": 43,
            "channels": ["AoA", "IAS"],
            "description": "Erroneous stall warning likely caused by ice in pitot probes."
        },
        {
            "id": 2,
            "type": "SENSOR_FAILURE",
            "label": "Sensor Discrepancy",
            "confidence": 89,
            "startTime": "11:14:28",
            "endTime": "11:14:40",
            "startIndex": 28,
            "endIndex": 40,
            "channels": ["AoA"],
            "description": "AoA sensor disagreement exceeding threshold."
        }
    ]
    
    timeline = [
        {"time": "11:14:00", "event": "Normal cruise FL350", "type": "info"},
        {"time": "11:14:25", "event": "Stall warning activates", "type": "warning"},
        {"time": "11:14:28", "event": "AoA sensor discrepancy detected", "type": "anomaly"},
        {"time": "11:14:30", "event": "Autopilot disconnect", "type": "warning"},
        {"time": "11:14:35", "event": "Crew takes manual control", "type": "info"},
        {"time": "11:14:43", "event": "Stall warning ceases", "type": "success"}
    ]
    
    return {
        "analysis_id": f"anl-{uuid.uuid4()}",
        "investigation_id": inv_id,
        "anomalies": anomalies,
        "timeline": timeline,
        "root_cause": "The stall warning was triggered by an erroneous AoA sensor reading. This pattern matches historic case AF447 with high similarity."
    }
