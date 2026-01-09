import json
import os
from pathlib import Path

def convert_line(line_data):
    # Extract existing values or use defaults
    timestamp = line_data.get("timestamp", "2025-06-12T08:09:00Z")
    metadata_old = line_data.get("metadata", {})
    flight_num = metadata_old.get("flight_number", "AI 7")
    date = metadata_old.get("date", "12 Jun 2025")
    aircraft_type = metadata_old.get("aircraft_type", "Boeing 787-8 Dreamliner")
    
    altitude_old = line_data.get("altitude", {})
    air_data_old = line_data.get("air_data", {})
    ias = air_data_old.get("ias_kts", 0)
    
    attitude_old = line_data.get("attitude", {})
    
    engine_old = line_data.get("engine", {})
    n1 = engine_old.get("n1_pct", 20)
    n2 = engine_old.get("n2_pct", 22)
    egt = engine_old.get("egt_degc", 460)
    
    systems_old = line_data.get("systems", {})
    warnings = line_data.get("warnings", [])
    pilot_actions = line_data.get("pilot_actions", [])
    events_old = line_data.get("events", [])

    # Construct new structure
    new_data = {
        "aircraft_type": aircraft_type,
        "metadata": {
            "flight_number": flight_num,
            "date": date,
            "origin": "DEL",
            "destination": "BOM"
        },
        "interval": "1s",
        "flight_duration": "00:00:00",
        "timestamp": timestamp,
        "position": {
            "latitude_deg": 28.5562,
            "longitude_deg": 77.1000
        },
        "altitude": {
            "pressure_altitude_ft": altitude_old.get("pressure_altitude_ft", 0),
            "radio_altitude_ft": altitude_old.get("radio_altitude_ft", 0)
        },
        "air_data": {
            "ias_kts": ias,
            "tas_kts": int(ias * 1.05),
            "groundspeed_kts": int(ias * 1.05),
            "mach": air_data_old.get("mach", 0.0),
            "vertical_speed_fpm": air_data_old.get("vertical_speed_fpm", 0)
        },
        "attitude": {
            "pitch_deg": attitude_old.get("pitch_deg", 0.0),
            "roll_deg": attitude_old.get("roll_deg", 0.0),
            "yaw_deg": 0.0,
            "heading_deg": attitude_old.get("heading_deg", 0),
            "g_load": {
                "longitudinal_g": 0.0,
                "lateral_g": 0.0,
                "vertical_g": 1.0
            }
        },
        "flight_controls": {
            "ailerons_deg": 0.0,
            "elevator_deg": 0.0,
            "rudder_deg": 0.0,
            "flaps_deg": 0,
            "slats_deg": 0,
            "spoilers_pct": 0,
            "trim_pitch_deg": 0.0,
            "trim_rudder_deg": 0.0
        },
        "pilot_inputs": {
            "yoke_pitch_input": 0.0,
            "yoke_roll_input": 0.0,
            "rudder_pedal_input": 0.0,
            "throttle_lever_pct": [n1, n1],
            "reverse_thrust": "OFF"
        },
        "engines": {
            "engine_1": {
                "N1_pct": n1,
                "N2_pct": n2,
                "EGT_C": egt,
                "fuel_flow_kg_hr": 2000,
                "oil_pressure_psi": 60,
                "vibration": 0.2
            },
            "engine_2": {
                "N1_pct": n1,
                "N2_pct": n2,
                "EGT_C": egt,
                "fuel_flow_kg_hr": 2000,
                "oil_pressure_psi": 60,
                "vibration": 0.2
            }
        },
        "systems": {
            "hydraulic_psi": 3000,
            "electrical_bus_v": 28,
            "apu_state": "OFF",
            "fuel_total_kg": 50000,
            "pressurization_cabin_alt_ft": 0,
            "ice_protection": {
                "wing": "OFF",
                "engine": "OFF"
            },
            "autopilot_mode": systems_old.get("autopilot", "OFF"),
            "autothrottle_mode": "OFF",
            "navigation_mode": "HDG",
            "gear": "DOWN" if altitude_old.get("radio_altitude_ft", 0) < 1500 else "UP"
        },
        "events": {
            "pilot_actions": pilot_actions,
            "warnings": warnings,
            "system_faults": [],
            "anomalies": events_old
        },
        "cvr": {
            "transcript": "",
            "atc": "",
            "alarms": []
        }
    }
    return new_data

def process_file(file_path):
    print(f"Processing: {file_path}")
    lines = []
    with open(file_path, "r") as f:
        for line in f:
            if line.strip():
                try:
                    data = json.loads(line)
                    # Check if already in new format by checking for 'engines' key
                    if "engines" in data and "aircraft_type" in data:
                         lines.append(data) # Already converted
                         continue
                    
                    converted = convert_line(data)
                    lines.append(converted)
                except Exception as e:
                    print(f"Error parsing line in {file_path}: {e}")
    
    with open(file_path, "w") as f:
        for line in lines:
            f.write(json.dumps(line) + "\n")

def main():
    dirs = [
        "c:/Users/HP/Desktop/Aerothon Flight Investigator- Hackstreet/Aerothon-HackStreet/backend/FDR_input",
        "c:/Users/HP/Desktop/Aerothon Flight Investigator- Hackstreet/Aerothon-HackStreet/Sample Input"
    ]
    
    for d in dirs:
        if not os.path.exists(d):
            print(f"Directory not found: {d}")
            continue
            
        for file in os.listdir(d):
            if file.endswith(".jsonl") and file != "Ahemdabad.jsonl":
                process_file(os.path.join(d, file))

if __name__ == "__main__":
    main()
