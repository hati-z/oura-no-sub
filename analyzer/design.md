# Analyzer Component Design

## Overview
The Analyzer component is the core logic layer responsible for ingesting, parsing, linking, and serving Oura Ring data. It is implemented in **Python** using standard libraries (csv, json) to ensure minimal dependencies.

## Location
Directory: `analyzer/`

## Data Sources
Reads from `../data/App Data/`.
- `dailyactivity.csv`: Activity scores, steps, calories.
- `dailysleep.csv`: Sleep scores and contributors.
- `sleepmodel.csv`: Detailed sleep metrics, Hypnograms (5-min phases), Heart Rate, HRV.
- `dailyreadiness.csv`: Readiness scores, contributors, temperature deviation.
- `dailyspo2.csv`: SpO2 averages and breathing disturbance index.
- `heartrate.csv`: 24h Heart Rate data points.

## Architecture

### 1. Data Loader
- **Responsibility**: Read CSV files and parse JSON columns.
- **Implementation**: Uses Python's built-in `csv` module.
- **Robustness**: Includes safety checks for missing files and malformed numbers (`_safe_int`, `_safe_float`).

### 2. Data Models (Python dataclasses)
The models encapsulate all metrics for a single day.

```python
@dataclass
class DailySleep(OuraDailyMetric):
    # Core Scores
    score: int
    contributors: Dict
    # Durations (seconds)
    total_sleep_duration: int
    deep_sleep_duration: int
    rem_sleep_duration: int
    light_sleep_duration: int
    awake_time: int
    # Vitals
    average_heart_rate: float
    lowest_heart_rate: int
    average_hrv: int
    average_spo2: float
    average_breath: float
    # Detailed Data
    hypnogram: str  # String of 5-min intervals (e.g. "442211...")
    heart_rate: Dict # JSON Graph data
    hrv: Dict        # JSON Graph data
```

```python
@dataclass
class DailyActivity(OuraDailyMetric):
    score: int
    steps: int
    active_calories: int
    total_calories: int
    activity_classes: str # String of 5-min intervals
    met_values: str
```

```python
@dataclass
class DailyReadiness(OuraDailyMetric):
    score: int
    temperature_deviation: float
    contributors: Dict
```

### 3. Analyzer Class
The `OuraAnalyzer` class orchestrates data loading and retrieval.

**Key Methods:**
- `initialize()`: Loads all CSV data into memory.
- `get_valid_days()`: Returns a sorted list of dates (YYYY-MM-DD) that have valid data (useful for calendar navigation).
- `get_sleep(start, end)`: Returns filtered `DailySleep` objects.
- `get_activity(start, end)`: Returns filtered `DailyActivity` objects.
- `get_readiness(start, end)`: Returns filtered `DailyReadiness` objects.
- `get_heart_rate(target_date)`: Returns 24h heart rate points including timestamp and source (Awake/Rest/Sleep).

## API Interface
The Analyzer is designed to be used by the FastAPI server as a singleton instance.

```python
analyzer = OuraAnalyzer(DATA_PATH)
analyzer.initialize()
# Usage
days = analyzer.get_valid_days()
sleep_data = analyzer.get_sleep(date, date)
```
