from fastapi import FastAPI, HTTPException, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
import zipfile
import shutil
from datetime import date
import sys
import os

sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from analyzer.analyzer import OuraAnalyzer

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
UPLOADS_DIR = os.path.join(BASE_DIR, 'uploads')
os.makedirs(UPLOADS_DIR, exist_ok=True)

# Initialize analyzer without a fixed path initially
analyzer = OuraAnalyzer()

def initialize_analyzer():
    # Priority: 1. uploads/AppData, 2. data/AppData
    upload_data_path = os.path.join(UPLOADS_DIR, 'App Data')
    legacy_data_path = os.path.join(BASE_DIR, 'data')
    
    if os.path.exists(upload_data_path):
        print(f"Found uploaded data at {upload_data_path}")
        analyzer.set_data_path(UPLOADS_DIR)
    elif os.path.exists(os.path.join(legacy_data_path, 'App Data')):
        print(f"Found legacy data at {legacy_data_path}")
        analyzer.set_data_path(legacy_data_path)
    
    analyzer.initialize()

app.mount("/static", StaticFiles(directory=os.path.join(BASE_DIR, "frontend")), name="static")

@app.on_event("startup")
async def startup_event():
    print("Initializing Analyzer...")
    initialize_analyzer()

@app.get("/api/days")
def get_available_days():
    """Returns list of days (YYYY-MM-DD) that have valid data."""
    return analyzer.get_valid_days()

@app.get("/api/summary")
def get_summary(date_str: str):
    try:
        target_date = date.fromisoformat(date_str)
        sleeps = analyzer.get_sleep(target_date, target_date)
        activity = analyzer.get_activity(target_date, target_date)
        readiness = analyzer.get_readiness(target_date, target_date)
        
        return {
            "date": date_str,
            "sleep_score": sleeps[0].score if sleeps else None,
            "activity_score": activity[0].score if activity else None,
            "readiness_score": readiness[0].score if readiness else None,
        }
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid date format")

@app.get("/api/sleep")
def get_sleep_detail(date_str: str):
    try:
        target_date = date.fromisoformat(date_str)
        sleeps = analyzer.get_sleep(target_date, target_date)
        if not sleeps: return {}
        record = sleeps[0]
        return {
            "score": record.score,
            "contributors": record.contributors,
            "total_sleep": record.total_sleep_duration,
            "deep_sleep": record.deep_sleep_duration,
            "rem_sleep": record.rem_sleep_duration,
            "light_sleep": record.light_sleep_duration,
            "awake_time": record.awake_time,
            "efficiency": record.contributors.get('efficiency'),
            "restfulness": record.contributors.get('restfulness'),
            "latency": record.latency,
            "bedtime_start": record.bedtime_start,
            "avg_hr": record.average_heart_rate,
            "lowest_hr": record.lowest_heart_rate,
            "avg_hrv": record.average_hrv,
            "avg_spo2": record.average_spo2,
            "avg_breath": record.average_breath,
            "hypnogram": record.hypnogram,
            "heart_rate_graph": record.heart_rate,
            "hrv_graph": record.hrv
        }
    except ValueError: raise HTTPException(status_code=400, detail="Error")

@app.get("/api/activity")
def get_activity_detail(date_str: str):
    try:
        target_date = date.fromisoformat(date_str)
        activities = analyzer.get_activity(target_date, target_date)
        if not activities: return {}
        record = activities[0]
        return {
            "score": record.score,
            "steps": record.steps,
            "active_calories": record.active_calories,
            "total_calories": record.total_calories,
            "classes": record.activity_classes,
        }
    except ValueError: raise HTTPException(status_code=400, detail="Error")

@app.get("/api/readiness")
def get_readiness_detail(date_str: str):
    try:
        target_date = date.fromisoformat(date_str)
        readiness = analyzer.get_readiness(target_date, target_date)
        if not readiness: return {}
        record = readiness[0]
        return {
            "score": record.score,
            "temperature_deviation": record.temperature_deviation,
            "contributors": record.contributors,
        }
    except ValueError: raise HTTPException(status_code=400, detail="Error")

@app.get("/api/heartrate")
def get_heartrate_detail(date_str: str):
    try:
        target_date = date.fromisoformat(date_str)
        # Get 24h HR map
        hr_points = analyzer.get_heart_rate(target_date)
        
        # Calculate stats (min, max, avg for the day)
        bpms = [p['bpm'] for p in hr_points if p['bpm'] > 0]
        stats = {
            "min": min(bpms) if bpms else 0,
            "max": max(bpms) if bpms else 0,
            "avg": int(sum(bpms)/len(bpms)) if bpms else 0
        }
        
        return {
            "points": hr_points,
            "stats": stats
        }
    except ValueError: raise HTTPException(status_code=400, detail="Error")

@app.post("/api/upload")
async def upload_zip(file: UploadFile = File(...)):
    if not file.filename.endswith('.zip'):
        raise HTTPException(status_code=400, detail="Only zip files are allowed")
    
    # Save uploaded file
    zip_path = os.path.join(UPLOADS_DIR, "export.zip")
    with open(zip_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
    
    # Extract zip
    try:
        with zipfile.ZipFile(zip_path, 'r') as zip_ref:
            # Check if it contains 'App Data'
            has_app_data = any('App Data' in name for name in zip_ref.namelist())
            if not has_app_data:
                # Some exports might have 'App Data' at the root, some might be nested
                # We'll just extract everything and let initialize_analyzer find it
                pass
            
            # Clean up old extraction
            for item in os.listdir(UPLOADS_DIR):
                if item != 'export.zip':
                    item_path = os.path.join(UPLOADS_DIR, item)
                    if os.path.isdir(item_path):
                        shutil.rmtree(item_path)
                    else:
                        os.remove(item_path)
            
            zip_ref.extractall(UPLOADS_DIR)
            
            # Handle potential nesting (e.g., zip contains a folder which contains 'App Data')
            # If 'App Data' is not at root, look for it
            if not os.path.exists(os.path.join(UPLOADS_DIR, 'App Data')):
                for root, dirs, files in os.walk(UPLOADS_DIR):
                    if 'App Data' in dirs:
                        # Found it! Move its contents up or just set path to here
                        found_path = os.path.join(root, 'App Data')
                        target_path = os.path.join(UPLOADS_DIR, 'App Data')
                        if found_path != target_path:
                            shutil.move(found_path, target_path)
                        break
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to process zip: {str(e)}")
    
    # Re-initialize analyzer
    initialize_analyzer()
    
    return {"status": "success", "days": analyzer.get_valid_days()}

@app.get("/")
async def read_index():
    return FileResponse(os.path.join(BASE_DIR, 'frontend', 'index.html'))

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
