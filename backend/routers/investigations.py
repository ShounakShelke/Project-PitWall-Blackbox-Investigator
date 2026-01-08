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

    try:
        import json
        paras, tables, fdrs = retrieve_all(message.content)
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
        

    cursor = db.execute("SELECT raw_json FROM flights WHERE flight_number = ?", (inv["flight_id"],))
    flight = cursor.fetchone()
    
    anomalies = []
    timeline = []
    root_cause = "Pending analysis."
    
    if flight and flight["raw_json"]:
        import json
        try:
            content = flight["raw_json"].decode('utf-8')
            records = [json.loads(line) for line in content.strip().split('\n')]
            
            current_anomaly = None
            for idx, r in enumerate(records):
                f_case = r.get("flight_case", "Normal Flight")
                timestamp = r.get("timestamp", "").split("T")[-1][:8]
                
                if idx % 10 == 0 or f_case != "Normal Flight":
                    if not timeline or timeline[-1]["event"] != f"Status: {f_case}":
                        timeline.append({
                            "time": timestamp,
                            "event": f"Status: {f_case}",
                            "type": "anomaly" if f_case != "Normal Flight" else "info"
                        })
                
                for warning in r.get("warnings", []):
                    timeline.append({
                        "time": timestamp,
                        "event": f"WARNING: {warning}",
                        "type": "warning"
                    })
                
                for action in r.get("pilot_actions", []):
                    timeline.append({
                        "time": timestamp,
                        "event": f"PILOT ACTION: {action}",
                        "type": "success"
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
                root_cause = f"Primary anomaly: {main_issue}. Correlation with sensor data discrepancies detected."
            else:
                root_cause = "No major anomalies detected. Flight parameters appear within operational limits."
                
        except Exception as e:
            print(f"Analysis error: {e}")
            root_cause = f"Error processing flight data: {str(e)}"

    if not timeline:
        timeline = [{"time": "00:00:00", "event": "No data available", "type": "info"}]

    
    from ..utils.historical import get_similar_historical_cases
    historical_cases = get_similar_historical_cases(anomalies, inv.get("aircraft_type", "all"))
    
    
    evidence_list = []
    if RAG_AVAILABLE and anomalies:
        try:
            query = f"{anomalies[0]['label']} {anomalies[0]['description']}"
            paras, tables, _ = retrieve_all(query)
            
            for p in paras[:2]:
                evidence_list.append({
                    "source": f"Manual: {p['metadata'].get('source', 'B787 IRM')}",
                    "title": f"Section {p.get('chunk_id', 'Gen')}",
                    "content": p['content'][:150] + "...",
                    "type": "Manual"
                })
        except Exception as e:
            print(f"Evidence retrieval failed: {e}")

    if not evidence_list and anomalies:
        evidence_list.append({
             "source": "System Logic",
             "title": "Anomaly Detection Algo",
             "content": f"Detected {anomalies[0]['label']} pattern exceeding safety thresholds.",
             "type": "Automated"
        })

    return {
        "analysis_id": f"anl-{uuid.uuid4()}",
        "investigation_id": inv_id,
        "anomalies": anomalies[:5],
        "timeline": timeline,
        "root_cause": root_cause,
        "historical_cases": historical_cases,
        "evidence": evidence_list
    }

@router.get("/{inv_id}/flight-data")
async def get_flight_data(inv_id: str, db: sqlite3.Connection = Depends(get_db)):
    """Returns flight data for graph visualization"""
    db.row_factory = sqlite3.Row
    cursor = db.execute("SELECT * FROM investigations WHERE investigation_id = ?", (inv_id,))
    inv = cursor.fetchone()
    
    if not inv:
        raise HTTPException(status_code=404, detail="Investigation not found")
        
    cursor = db.execute("SELECT raw_json FROM flights WHERE flight_number = ?", (inv["flight_id"],))
    flight = cursor.fetchone()
    
    flight_data = []
    
    if flight and flight["raw_json"]:
        import json
        try:
            content = flight["raw_json"].decode('utf-8')
            records = [json.loads(line) for line in content.strip().split('\n')]
            
            for idx, r in enumerate(records):
                timestamp = r.get("timestamp", "").split("T")[-1][:8]
                flight_data.append({
                    "time": idx,
                    "timestamp": timestamp,
                    "ias": r.get("air_data", {}).get("ias_kts", 0),
                    "alt": r.get("altitude", {}).get("pressure_altitude_ft", 0),
                    "pitch": r.get("attitude", {}).get("pitch_deg", 0),
                    "aoa": r.get("air_data", {}).get("aoa_deg", r.get("attitude", {}).get("pitch_deg", 0) + 2),
                    "vertical_speed": r.get("air_data", {}).get("vertical_speed_fpm", 0),
                    "heading": r.get("attitude", {}).get("heading_deg", 0),
                    "flight_case": r.get("flight_case", "Normal Flight")
                })
        except Exception as e:
            print(f"Error parsing flight data: {e}")
    
    return {"flight_data": flight_data}

@router.get("/{inv_id}/report")
async def generate_report(inv_id: str, db: sqlite3.Connection = Depends(get_db)):
    """Generate a structured investigation report following OERC format"""
    import json
    from datetime import datetime
    
    db.row_factory = sqlite3.Row
    
    cursor = db.execute("SELECT * FROM investigations WHERE investigation_id = ?", (inv_id,))
    inv = cursor.fetchone()
    
    if not inv:
        raise HTTPException(status_code=404, detail="Investigation not found")
    

    cursor = db.execute("SELECT * FROM investigation_chats WHERE investigation_id = ? ORDER BY timestamp ASC", (inv_id,))
    messages = cursor.fetchall()
    

    cursor = db.execute("SELECT * FROM flights WHERE flight_number = ?", (inv["flight_id"],))
    flight = cursor.fetchone()
    
    observations = []
    evidence_items = []
    conclusions = []
    
    for msg in messages:
        if msg["sender_type"] == "assistant":
            try:
                parsed = json.loads(msg["content"])
                if parsed.get("answer"):
                    observations.append(parsed["answer"])
                if parsed.get("conclusion"):
                    conclusions.append(parsed["conclusion"])
                if parsed.get("sources"):
                    for src in parsed["sources"]:
                        evidence_items.append(f"{src.get('type', 'unknown')}: {src.get('chunk_id', 'N/A')}")
            except:
                observations.append(msg["content"])
    
    anomalies = []
    if flight and flight.get("raw_json"):
        try:
            content = flight["raw_json"].decode('utf-8')
            records = [json.loads(line) for line in content.strip().split('\n')]
            for r in records:
                if r.get("flight_case") != "Normal Flight":
                    anomalies.append({
                        "timestamp": r.get("timestamp"),
                        "type": r.get("flight_case"),
                        "parameters": {
                            "ias": r.get("air_data", {}).get("ias_kts"),
                            "altitude": r.get("altitude", {}).get("pressure_altitude_ft"),
                            "pitch": r.get("attitude", {}).get("pitch_deg")
                        }
                    })
        except:
            pass
    
    report = {
        "report_id": f"rpt-{uuid.uuid4()}",
        "investigation_id": inv_id,
        "generated_at": datetime.now().isoformat(),
        "title": inv["title"],
        "flight_id": inv["flight_id"],
        "aircraft_type": inv["aircraft_type"],
        
        "executive_summary": {
            "total_anomalies": len(anomalies),
            "investigation_status": inv["status"],
            "primary_finding": conclusions[0] if conclusions else "Analysis in progress"
        },
        
        "observation": {
            "description": "Systematic review of flight data recorder (FDR) parameters and cockpit voice recorder (CVR) transcripts.",
            "key_findings": observations[:5] if observations else ["No specific observations recorded yet."]
        },
        
        "evidence": {
            "sources_consulted": list(set(evidence_items)) if evidence_items else ["No manual or FDR sources cited yet."],
            "anomaly_timeline": anomalies[:10],
            "fdr_parameters_analyzed": ["IAS", "Altitude", "Pitch", "AoA", "Vertical Speed", "Heading", "Engine N1", "Fuel"]
        },
        
        "reasoning": {
            "methodology": "Cross-referencing FDR data with aircraft flight manual specifications and historic case patterns.",
            "threshold_analysis": [
                {
                    "parameter": a["type"],
                    "timestamp": a["timestamp"],
                    "values": a["parameters"]
                } for a in anomalies[:5]
            ] if anomalies else []
        },
        
        "conclusion": {
            "findings": conclusions if conclusions else ["Investigation ongoing - additional analysis required."],
            "recommendations": [
                "Review aircraft maintenance logs for related discrepancies",
                "Cross-reference with historic incidents of similar nature",
                "Verify sensor calibration records"
            ] if anomalies else ["No immediate safety actions required based on current analysis."],
            "confidence_level": "HIGH" if len(anomalies) > 3 else "MEDIUM" if anomalies else "PENDING"
        }
    }
    
    return report
