import sys
import os
from datetime import date
from analyzer import OuraAnalyzer

def main():
    # Calculate root path relative to this script
    current_dir = os.path.dirname(os.path.abspath(__file__))
    project_root = os.path.dirname(current_dir)
    data_path = os.path.join(project_root, 'data')

    print(f"Analyzer running from: {current_dir}")
    print(f"Data path: {data_path}")

    analyzer = OuraAnalyzer(data_path)
    analyzer.initialize()

    # Verification Query
    start_date = date(2023, 1, 1)
    end_date = date(2025, 12, 31)

    print(f"\nQuerying data from {start_date} to {end_date}...")
    sleep_data = analyzer.get_sleep(start_date, end_date)
    activity_data = analyzer.get_activity(start_date, end_date)

    if sleep_data:
        print("\nSample Sleep Record:")
        record = sleep_data[0]
        print(f"ID: {record.id}")
        print(f"Day: {record.day}")
        print(f"Score: {record.score}")
        print(f"Total Sleep: {record.total_sleep_duration}s")
        print(f"Avg HR: {record.average_heart_rate}")
        
        # Verify Graph Data
        print(f"Hypnogram Length: {len(record.hypnogram)} chars")
        print(f"Hypnogram (First 50): {record.hypnogram[:50]}...")
        
        if record.heart_rate:
            items = record.heart_rate.get('items', [])
            print(f"Heart Rate Data Points: {len(items)}")
            print(f"Heart Rate Interval: {record.heart_rate.get('interval')}")
        else:
            print("Heart Rate Data: None")

    if activity_data:
        print("\nSample Activity Record:")
        record = activity_data[0]
        print(f"ID: {record.id}")
        print(f"Steps: {record.steps}")
        
        # Verify Graph Data
        print(f"Activity Classes Length: {len(record.activity_classes)} chars")
        print(f"Activity Classes (First 50): {record.activity_classes[:50]}...")
        print(f"MET Data Present: {bool(record.met_values)}")

if __name__ == "__main__":
    main()
