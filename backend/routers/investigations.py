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

        # Build context if evidence found, else pass a flag
        context = build_context(paras, tables, fdrs) if (paras or tables or fdrs) else "NO LOCAL CONTEXT"
        
        response_text = call_ollama(context, message.content)
        
        try:
            response_data = json.loads(response_text)
        except:
            response_data = {
                "answer": response_text,
                "conclusion": "General analysis provided",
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
        
    # Find associated flight
    cursor = db.execute("SELECT raw_json FROM flights WHERE flight_number = ?", (inv["flight_id"],))
    flight = cursor.fetchone()
    
    anomalies = []
    timeline = []
    root_cause = "Pending analysis."
    
    if flight and flight["raw_json"]:
        import json
        try:
            # Reconstruct analyzed data from stored blob
            content = flight["raw_json"].decode('utf-8')
            records = [json.loads(line) for line in content.strip().split('\n')]
            
            # 1. Group anomalies into segments
            current_anomaly = None
            for idx, r in enumerate(records):
                f_case = r.get("flight_case", "Normal Flight")
                timestamp = r.get("timestamp", "").split("T")[-1][:8]
                
                # Build timeline every 5 minutes or on change
                if idx % 5 == 0 or (current_anomaly and f_case == "Normal Flight"):
                    timeline.append({
                        "time": timestamp,
                        "event": f"Status: {f_case}",
                        "type": "anomaly" if f_case != "Normal Flight" else "info"
                    })

                if f_case != "Normal Flight":
                    if not current_anomaly or current_anomaly["type"] != f_case:
                        if current_anomaly: 
                            current_anomaly["endTime"] = timestamp
                            current_anomaly["endIndex"] = idx
                            anomalies.append(current_anomaly)
                        
                        current_anomaly = {
                            "id": len(anomalies) + 1,
                            "type": f_case.upper().replace(" ", "_"),
                            "label": f_case,
                            "confidence": int(r.get("similarity_score", 0.9) * 100),
                            "startTime": timestamp,
                            "startIndex": idx,
                            "channels": ["IAS", "Altitude", "Pitch"], # Simplified
                            "description": f"Detected {f_case} pattern in flight telemetry."
                        }
                elif current_anomaly:
                    current_anomaly["endTime"] = timestamp
                    current_anomaly["endIndex"] = idx
                    anomalies.append(current_anomaly)
                    current_anomaly = None
            
            if current_anomaly: anomalies.append(current_anomaly)
            
            # 2. Determine Root Cause
            if anomalies:
                main_issue = anomalies[0]["label"]
                root_cause = f"The primary anomaly identified is {main_issue}. Analysis suggests a high correlation with sensor discrepancies during the critical phase of flight."
            else:
                root_cause = "No major anomalies detected. Flight parameters appear within operational limits."
                
        except Exception as e:
            print(f"Analysis error: {e}")
            root_cause = f"Error processing flight data: {str(e)}"

    # Fallback to defaults if empty
    if not timeline:
        timeline = [{"time": "00:00:00", "event": "No data available", "type": "info"}]

    return {
        "analysis_id": f"anl-{uuid.uuid4()}",
        "investigation_id": inv_id,
        "anomalies": anomalies[:5], # Limit to top 5
        "timeline": timeline,
        "root_cause": root_cause
    }
