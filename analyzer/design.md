# Analyzer Component Design

## Overview
The Analyzer component is the core logic layer responsible for ingesting, parsing, linking, and serving Oura Ring data. It is implemented in **Python** for ease of data manipulation.

## Location
Directory: `analyzer/`

## Data Sources
Reads from `../data/App Data/`.
- `dailyactivity.csv`
- `dailysleep.csv`
- `sleepmodel.csv` (Detailed sleep metrics, Hypnograms, HR)
(And others as needed)

## Architecture

### 1. Data Loader
- **Responsibility**: Read CSV files.
- **Implementation**: Python's built-in `csv` module or `pandas` (if simple enough, standard lib is fine, but pandas is standard for this).
- **Decision**: Use **Pandas** if available, falling back to standard lib if environment restricts using pip.
    - *Check*: The user has `python3`. I should check if `pandas` is installed or valid to use. For now, I will write the code to be dependency-light or easily installable.
    - *Better approach*: Use standard `json` and `csv` modules to avoid "pip install" issues unless user wants complex analysis. User said "for data analysis python is better", implying potential use of pandas/numpy. I will start with a structure that supports it but implement with standard lib first to ensure it runs immediately, or check for pandas.

### 2. Data Models (Python dataclasses)
```python
@dataclass
class DailySleep:
    id: str
    date: date
    score: int
    contributors: dict  # nested json
    # Detailed Metrics
    total_sleep_duration: int
    deep_sleep_duration: int
    rem_sleep_duration: int
    avg_hr: float
    # Graph Data
    hypnogram: str  # e.g., "442211..."
    heart_rate: dict # {items: [60, 62...], interval: 300}
    ...
```

### Activity Model
```python
@dataclass
class DailyActivity:
    ...
    # Graph Data
    activity_classes: str  # 5-min activity levels e.g. "1223..."
    met_values: str # MET values string
```

### 3. Analyzer Class
- `load_data()`: Reads files.
- `get_sleep(start, end)`: Returns filtered list.
- `get_activity(start, end)`: Returns filtered list.

## API Interface
```python
class OuraAnalyzer:
    def __init__(self, data_path: str):
        ...
    def load_data(self):
        ...
    def get_sleep_data(self, start_date, end_date):
        ...
```
