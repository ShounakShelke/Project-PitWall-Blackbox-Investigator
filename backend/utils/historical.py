
import json
import os
from pathlib import Path
from difflib import SequenceMatcher

HISTORICAL_DIR = Path(__file__).resolve().parent.parent / "historical"

def get_similar_historical_cases(current_anomalies, current_aircraft_type="all"):
    """
    Scans the historical directory and finds cases with similar anomalies or descriptions.
    """
    matches = []
    
    if not HISTORICAL_DIR.exists():
        return []

    query_str = " ".join([a.get("type", "") + " " + a.get("label", "") for a in current_anomalies]).lower()
    if not query_str:
        query_str = "normal flight"

    for f_path in HISTORICAL_DIR.glob("*.jsonl"):
        try:
            with open(f_path, "r", encoding="utf-8") as f:
                first_line = f.readline()
                if not first_line: continue
                
                data = json.loads(first_line)
                meta = data.get("metadata", {})
                
                case_desc = (meta.get("description", "") + " " + meta.get("findings", "") + " " + data.get("flight_case", "")).lower()
                
                similarity = SequenceMatcher(None, query_str, case_desc).ratio()
                
                if current_aircraft_type != "all" and current_aircraft_type.lower() in data.get("aircraft_type", "").lower():
                    similarity += 0.2
                
                if similarity > 0.3: 
                    matches.append({
                        "case_id": meta.get("flight_number", f_path.stem),
                        "date": meta.get("date", "Unknown"),
                        "description": meta.get("description", "No description"),
                        "findings": meta.get("findings", "No findings"),
                        "match_score": int(min(similarity * 100, 99)),
                        "file_path": str(f_path.name)
                    })
        except Exception as e:
            print(f"Error reading historical file {f_path}: {e}")
            continue
            
    return sorted(matches, key=lambda x: x['match_score'], reverse=True)[:3]
