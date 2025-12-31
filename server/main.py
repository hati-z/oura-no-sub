from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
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
DATA_PATH = os.path.join(BASE_DIR, 'data')

analyzer = OuraAnalyzer(DATA_PATH)

app.mount("/static", StaticFiles(directory=os.path.join(BASE_DIR, "frontend")), name="static")

@app.on_event("startup")
async def startup_event():
    print("Initializing Analyzer...")
    analyzer.initialize()

@app.get("/api/days")
def get_available_days():
    """Returns list of days (YYYY-MM-DD) that have valid data."""
    return analyzer.get_valid_days()

@app.post("/api/reload")
def reload_data():
    """Triggers a reload of the analyzer data."""
    analyzer.reload()
    return {"message": "Data reloaded successfully"}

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

@app.get("/")
async def read_index():
    return FileResponse(os.path.join(BASE_DIR, 'frontend', 'index.html'))

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
