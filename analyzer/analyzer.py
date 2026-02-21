import csv
import json
import os
from datetime import datetime, date, timedelta
from dataclasses import dataclass, field
from typing import List, Dict, Optional, Any

@dataclass
class OuraDailyMetric:
    id: str
    day: str  # YYYY-MM-DD
    timestamp: str  # ISO Timestamp
    score: int
    contributors: Dict[str, Any]

@dataclass
class DailySleep(OuraDailyMetric):
    # Expanded metrics from sleepmodel.csv
    total_sleep_duration: int = 0
    deep_sleep_duration: int = 0
    rem_sleep_duration: int = 0
    light_sleep_duration: int = 0
    awake_time: int = 0
    time_in_bed: int = 0
    bedtime_start: str = ""
    bedtime_end: str = ""
    average_heart_rate: float = 0.0
    lowest_heart_rate: int = 0
    average_hrv: int = 0
    average_breath: float = 0.0
    latency: int = 0
    # SpO2 Data
    average_spo2: float = 0.0
    breathing_disturbance_index: int = 0
    # High-frequency data
    hypnogram: str = "" # sleep_phase_5_min
    heart_rate: Dict[str, Any] = field(default_factory=dict) # JSON with 'items'
    hrv: Dict[str, Any] = field(default_factory=dict) # JSON with 'items'

@dataclass
class DailyActivity(OuraDailyMetric):
    active_calories: int
    steps: int
    total_calories: int
    target_calories: int
    # High-frequency data
    activity_classes: str = "" # class_5_min
    met_values: str = "" # met column (likely a long string of met values)

@dataclass
class DailyReadiness(OuraDailyMetric):
    temperature_deviation: float = 0.0
    temperature_trend_deviation: float = 0.0

@dataclass
class HeartRatePoint:
    timestamp: str
    bpm: int
    source: str

class OuraAnalyzer:
    def __init__(self, root_data_path: str = None):
        self.sleep_data: List[DailySleep] = []
        self.activity_data: List[DailyActivity] = []
        self.readiness_data: List[DailyReadiness] = []
        self.heart_rate_data: Dict[str, List[HeartRatePoint]] = {} # day -> list of points
        
        if root_data_path:
            self.set_data_path(root_data_path)
        else:
            self.data_path = None

    def set_data_path(self, root_data_path: str):
        """Sets the data path and points to 'App Data' subfolder."""
        # Check if root_data_path itself is 'App Data' or contains it
        if os.path.basename(root_data_path) == 'App Data':
            self.data_path = root_data_path
        else:
            self.data_path = os.path.join(root_data_path, 'App Data')

    def initialize(self):
        """Loads all data from CSV files."""
        # Explicitly clear existing data
        self.sleep_data = []
        self.activity_data = []
        self.readiness_data = []
        self.heart_rate_data = {}

        if not self.data_path or not os.path.exists(self.data_path):
            print(f"Warning: Data path {self.data_path} does not exist.")
            return

        print(f"Loading data from {self.data_path}...")
        self.sleep_data = self._load_sleep_data()
        self.activity_data = self._load_activity_data()
        self.readiness_data = self._load_readiness_data()
        self.heart_rate_data = self._load_heart_rate_data()
        print(f"Loaded {len(self.sleep_data)} sleep records.")
        print(f"Loaded {len(self.activity_data)} activity records.")
        print(f"Loaded {len(self.readiness_data)} readiness records.")
        print(f"Loaded HR data for {len(self.heart_rate_data)} days.")

    def _safe_int(self, value: Any, default: int = 0) -> int:
        if not value: return default
        try: return int(float(value)) 
        except (ValueError, TypeError): return default

    def _safe_float(self, value: Any, default: float = 0.0) -> float:
        if not value: return default
        try: return float(value)
        except (ValueError, TypeError): return default

    def _parse_json(self, json_str: str) -> Dict[str, Any]:
        try: return json.loads(json_str)
        except json.JSONDecodeError: return {}

    def _load_spo2_data(self) -> Dict[str, Dict]:
        data = {}
        file_path = os.path.join(self.data_path, 'dailyspo2.csv')
        if os.path.exists(file_path):
            with open(file_path, 'r', encoding='utf-8') as f:
                reader = csv.DictReader(f, delimiter=';')
                for row in reader:
                    day = row['day']
                    spo2_json = self._parse_json(row.get('spo2_percentage', '{}'))
                    data[day] = {
                        'avg': spo2_json.get('average', 98.0), # Default healthy if missing? Or 0. No, let's keep it clean.
                        'bdi': self._safe_int(row.get('breathing_disturbance_index'))
                    }
        return data

    def _load_sleep_data(self) -> List[DailySleep]:
        scores_map = {} 
        score_file = os.path.join(self.data_path, 'dailysleep.csv')
        
        # Load SpO2 map
        spo2_map = self._load_spo2_data()

        if os.path.exists(score_file):
            with open(score_file, 'r', encoding='utf-8') as f:
                reader = csv.DictReader(f, delimiter=';')
                for row in reader:
                    scores_map[row['day']] = {
                        'id': row['id'],
                        'score': self._safe_int(row.get('score')),
                        'contributors': self._parse_json(row.get('contributors', '{}')),
                        'timestamp': row['timestamp']
                    }
        
        details_file = os.path.join(self.data_path, 'sleepmodel.csv')
        results = []
        
        if os.path.exists(details_file):
            with open(details_file, 'r', encoding='utf-8') as f:
                reader = csv.DictReader(f, delimiter=';')
                for row in reader:
                    day = row['day']
                    score_data = scores_map.get(day, {})
                    spo2 = spo2_map.get(day, {'avg': 0.0, 'bdi': 0})
                    
                    results.append(DailySleep(
                        id=row['id'], day=day, timestamp=row.get('bedtime_end', ''),
                        score=score_data.get('score', 0), contributors=score_data.get('contributors', {}),
                        total_sleep_duration=self._safe_int(row.get('total_sleep_duration')),
                        deep_sleep_duration=self._safe_int(row.get('deep_sleep_duration')),
                        rem_sleep_duration=self._safe_int(row.get('rem_sleep_duration')),
                        light_sleep_duration=self._safe_int(row.get('light_sleep_duration')),
                        awake_time=self._safe_int(row.get('awake_time')),
                        time_in_bed=self._safe_int(row.get('time_in_bed')),
                        bedtime_start=row.get('bedtime_start', ''), bedtime_end=row.get('bedtime_end', ''),
                        average_heart_rate=self._safe_float(row.get('average_heart_rate')),
                        lowest_heart_rate=self._safe_int(row.get('lowest_heart_rate')),
                        average_hrv=self._safe_int(row.get('average_hrv')), 
                        average_breath=self._safe_float(row.get('average_breath')),
                        latency=self._safe_int(row.get('latency')),
                        # SpO2 
                        average_spo2=spo2['avg'],
                        breathing_disturbance_index=spo2['bdi'],
                        # Graphs
                        hypnogram=row.get('sleep_phase_5_min', ''),
                        heart_rate=self._parse_json(row.get('heart_rate', '{}')),
                        hrv=self._parse_json(row.get('hrv', '{}'))
                    ))
        return results

    def _load_activity_data(self) -> List[DailyActivity]:
        file_path = os.path.join(self.data_path, 'dailyactivity.csv')
        if not os.path.exists(file_path): return []

        results = []
        with open(file_path, 'r', encoding='utf-8') as f:
            reader = csv.DictReader(f, delimiter=';')
            for row in reader:
                try:
                    results.append(DailyActivity(
                        id=row['id'], day=row['day'], timestamp=row['timestamp'],
                        score=self._safe_int(row.get('score')),
                        active_calories=self._safe_int(row.get('active_calories')),
                        steps=self._safe_int(row.get('steps')),
                        total_calories=self._safe_int(row.get('total_calories')),
                        target_calories=self._safe_int(row.get('target_calories')),
                        contributors=self._parse_json(row.get('contributors', '{}')),
                        activity_classes=row.get('class_5_min', ''),
                        met_values=row.get('met', '')
                    ))
                except Exception as e: print(f"Error parsing activity: {e}")
        return results

    def _load_readiness_data(self) -> List[DailyReadiness]:
        file_path = os.path.join(self.data_path, 'dailyreadiness.csv')
        if not os.path.exists(file_path): return []

        results = []
        with open(file_path, 'r', encoding='utf-8') as f:
            reader = csv.DictReader(f, delimiter=';')
            for row in reader:
                try:
                    results.append(DailyReadiness(
                        id=row['id'], day=row['day'], timestamp=row['timestamp'],
                        score=self._safe_int(row.get('score')),
                        contributors=self._parse_json(row.get('contributors', '{}')),
                        temperature_deviation=self._safe_float(row.get('temperature_deviation')),
                        temperature_trend_deviation=self._safe_float(row.get('temperature_trend_deviation'))
                    ))
                except Exception as e: print(f"Error parsing readiness: {e}")
        return results

    def _load_heart_rate_data(self) -> Dict[str, List[HeartRatePoint]]:
        file_path = os.path.join(self.data_path, 'heartrate.csv')
        if not os.path.exists(file_path): return {}

        data_by_day = {}
        with open(file_path, 'r', encoding='utf-8') as f:
            reader = csv.DictReader(f, delimiter=';')
            for row in reader:
                try:
                    ts_str = row['timestamp']
                    day = ts_str.split('T')[0] 
                    if day not in data_by_day: data_by_day[day] = []
                    
                    data_by_day[day].append(HeartRatePoint(
                        timestamp=ts_str,
                        bpm=self._safe_int(row.get('bpm')),
                        source=row.get('source', '')
                    ))
                except Exception: pass
        return data_by_day
        
    def get_valid_days(self) -> List[str]:
        """Returns a sorted list of days (YYYY-MM-DD) that have valid sleep/readiness scores."""
        # Define 'valid' as having a Sleep Score > 0 AND Readiness Score > 0?
        # Or just any data? User said "ring was not weared enough".
        # Let's say if Sleep Score exists and is > 0, it's a valid day.
        
        valid = set()
        for s in self.sleep_data:
            if s.score > 0: valid.add(s.day)
            
        # Optional: Intersect with Readiness?
        # for r in self.readiness_data:
        #    if r.score > 0: valid.add(r.day)
            
        return sorted(list(valid))

    def get_sleep(self, start_date: date, end_date: date) -> List[DailySleep]:
        filtered = []
        for record in self.sleep_data:
            record_date = datetime.strptime(record.day, '%Y-%m-%d').date()
            if start_date <= record_date <= end_date: filtered.append(record)
        return filtered

    def get_activity(self, start_date: date, end_date: date) -> List[DailyActivity]:
        filtered = []
        for record in self.activity_data:
            record_date = datetime.strptime(record.day, '%Y-%m-%d').date()
            if start_date <= record_date <= end_date: filtered.append(record)
        return filtered

    def get_readiness(self, start_date: date, end_date: date) -> List[DailyReadiness]:
        filtered = []
        for record in self.readiness_data:
            record_date = datetime.strptime(record.day, '%Y-%m-%d').date()
            if start_date <= record_date <= end_date: filtered.append(record)
        return filtered

    def get_heart_rate(self, target_date: date) -> List[Dict]:
        """Returns HR points for a specific day."""
        day_str = target_date.strftime('%Y-%m-%d')
        points = self.heart_rate_data.get(day_str, [])
        return [{'timestamp': p.timestamp, 'bpm': p.bpm, 'source': p.source} for p in points]
