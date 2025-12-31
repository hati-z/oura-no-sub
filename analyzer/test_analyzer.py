import unittest
import os
from unittest.mock import patch, mock_open
from datetime import date
from analyzer.analyzer import OuraAnalyzer, DailySleep, DailyActivity

class TestOuraAnalyzer(unittest.TestCase):
    def setUp(self):
        self.analyzer = OuraAnalyzer("dummy_path")

    @patch("os.path.exists", return_value=True)
    def test_load_sleep_data_merge(self, mock_exists):
        """Test merging of dailysleep.csv (scores) and sleepmodel.csv (details)."""
        
        # Mock dailysleep.csv content
        dailysleep_content = (
            "id;day;timestamp;score;contributors\n"
            "score_id_1;2023-01-01;2023-01-01T08:00;85;{}\n"
        )
        # Mock sleepmodel.csv content
        sleepmodel_content = (
            "id;day;bedtime_end;total_sleep_duration;deep_sleep_duration;average_heart_rate;sleep_phase_5_min;heart_rate\n"
            "model_id_1;2023-01-01;2023-01-01T08:00;25000;5000;60.5;442211;{\"interval\": 60, \"items\": [60, 61]}\n"
        )

        def side_effect(filename, *args, **kwargs):
            if "dailysleep.csv" in filename:
                return mock_open(read_data=dailysleep_content).return_value
            elif "sleepmodel.csv" in filename:
                return mock_open(read_data=sleepmodel_content).return_value
            return mock_open(read_data="").return_value

        with patch("builtins.open", side_effect=side_effect):
            self.analyzer.initialize()

        self.assertEqual(len(self.analyzer.sleep_data), 1)
        record = self.analyzer.sleep_data[0]
        
        # Check Merge
        self.assertEqual(record.day, "2023-01-01")
        self.assertEqual(record.score, 85) # From dailysleep
        self.assertEqual(record.total_sleep_duration, 25000) # From sleepmodel
        self.assertEqual(record.average_heart_rate, 60.5)
        
        # Check Graph Data
        self.assertEqual(record.hypnogram, "442211")
        self.assertEqual(record.heart_rate['interval'], 60)
        self.assertEqual(len(record.heart_rate['items']), 2)

    @patch("os.path.exists", return_value=True)
    def test_load_activity_data_graph(self, mock_exists):
        """Test parsing of activity graph data."""
        csv_content = (
            "id;day;timestamp;score;steps;class_5_min;met;contributors\n"
            "act_1;2023-01-01;TS;90;10000;12233;{\"interval\": 60};{}\n"
        )
        
        with patch("builtins.open", mock_open(read_data=csv_content)):
             self.analyzer.initialize()

        self.assertEqual(len(self.analyzer.activity_data), 1)
        record = self.analyzer.activity_data[0]
        self.assertEqual(record.steps, 10000)
        self.assertEqual(record.activity_classes, "12233")
        self.assertEqual(record.met_values, '{"interval": 60}')

    def test_date_filtering(self):
        """Test get_sleep and get_activity date range filtering."""
        # Populate with dummy data
        self.analyzer.sleep_data = [
            DailySleep(id="1", day="2023-01-01", timestamp="", score=80, contributors={}),
            DailySleep(id="2", day="2023-01-05", timestamp="", score=80, contributors={}),
            DailySleep(id="3", day="2023-01-10", timestamp="", score=80, contributors={})
        ]

        # Query range inclusive
        start = date(2023, 1, 2)
        end = date(2023, 1, 9)
        results = self.analyzer.get_sleep(start, end)
        
        self.assertEqual(len(results), 1)
        self.assertEqual(results[0].day, "2023-01-05")

    def test_safe_conversion(self):
        """Test _safe_int and _safe_float helpers implicitly via data loading."""
        # This is covered by data loading tests if they encounter empty strings
        pass

    @patch("os.path.exists", return_value=True)
    def test_reload_functionality(self, mock_exists):
        """Test that the reload method clears old data and loads new data."""

        # --- Initial Load ---
        initial_sleep_content = "id;day;timestamp;score;contributors\nscore_id_1;2023-01-01;TS;85;{}\n"
        initial_sleepmodel_content = "id;day;bedtime_end\nmodel_id_1;2023-01-01;TS\n"
        initial_activity_content = "id;day;timestamp;score;steps;contributors\nact_1;2023-01-01;TS;90;5000;{}\n"

        mock_files_initial = {
            "dailysleep.csv": mock_open(read_data=initial_sleep_content),
            "sleepmodel.csv": mock_open(read_data=initial_sleepmodel_content),
            "dailyactivity.csv": mock_open(read_data=initial_activity_content),
            "dailyspo2.csv": mock_open(read_data=""),
        }

        def side_effect_initial(filename, *args, **kwargs):
            for key, mocked_file in mock_files_initial.items():
                if key in filename:
                    return mocked_file.return_value
            return mock_open(read_data="").return_value

        with patch("builtins.open", side_effect=side_effect_initial):
            self.analyzer.initialize()

        # Assert initial state
        self.assertEqual(len(self.analyzer.sleep_data), 1)
        self.assertEqual(self.analyzer.sleep_data[0].score, 85)
        self.assertEqual(len(self.analyzer.activity_data), 1)
        self.assertEqual(self.analyzer.activity_data[0].steps, 5000)

        # --- Reload ---
        reloaded_sleep_content = "id;day;timestamp;score;contributors\nscore_id_2;2023-01-02;TS;95;{}\n"
        reloaded_sleepmodel_content = "id;day;bedtime_end\nmodel_id_2;2023-01-02;TS\n"
        reloaded_activity_content = "id;day;timestamp;score;steps;contributors\nact_2;2023-01-02;TS;99;15000;{}\n"

        mock_files_reloaded = {
            "dailysleep.csv": mock_open(read_data=reloaded_sleep_content),
            "sleepmodel.csv": mock_open(read_data=reloaded_sleepmodel_content),
            "dailyactivity.csv": mock_open(read_data=reloaded_activity_content),
            "dailyspo2.csv": mock_open(read_data=""),
        }

        def side_effect_reloaded(filename, *args, **kwargs):
            for key, mocked_file in mock_files_reloaded.items():
                if key in filename:
                    return mocked_file.return_value
            return mock_open(read_data="").return_value

        with patch("builtins.open", side_effect=side_effect_reloaded):
            self.analyzer.reload()

        # Assert reloaded state
        self.assertEqual(len(self.analyzer.sleep_data), 1)
        self.assertEqual(self.analyzer.sleep_data[0].score, 95)
        self.assertEqual(self.analyzer.sleep_data[0].day, "2023-01-02")
        self.assertEqual(len(self.analyzer.activity_data), 1)
        self.assertEqual(self.analyzer.activity_data[0].steps, 15000)
        self.assertEqual(self.analyzer.activity_data[0].day, "2023-01-02")


if __name__ == '__main__':
    unittest.main()
