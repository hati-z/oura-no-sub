# Frontend Design - Oura Web/Mobile App

## Overview
A responsive web application that mimics the premium "Oura Membership" experience. It displays the data processed by the Analyzer.

## Architecture

### Backend (`server/`)
- **Technology**: FastAPI (Python)
    - Chosen for easy integration with existing `analyzer.py`.
    - Lightweight and fast.
- **Endpoints**:
    - `/api/init`: Initializes analyzer.
    - `/api/summary?date=YYYY-MM-DD`: Returns main scores (Sleep, Activity, Readiness) for a specific day.
    - `/api/sleep?date=YYYY-MM-DD`: Returns detailed sleep data (hypnogram, HR, contributors).
    - `/api/activity?date=YYYY-MM-DD`: Returns detailed activity data (graphs, classes).
    - `/api/trends?start=...&end=...`: Returns long-term trend data.

### Frontend (`frontend/`)
- **Technology**: React (Vite) + Vanilla CSS.
- **Responsive**: Mobile-first design that scales to desktop.
- **Theme**: "Oura Dark" (Black backgrounds, white text, vibrant accent colors for scores).

## UI / UX Design

### Color Palette
- **Background**: `#000000` (Pure Black) or `#121212` (Dark Gray)
- **Text**: `#FFFFFF` (White), `#A0A0A0` (Gray for labels)
- **Accents**:
    - **Readiness**: `#2ECC71` (Green)
    - **Sleep**: `#3498DB` (Blue) or `#8E44AD` (Purple for Deep Sleep)
    - **Activity**: `#E67E22` (Orange)

### Views

#### 1. Dashboard (Home)
- **Header**: Current Date.
- **Score Rings**: Three circular progress bars for Readiness, Sleep, Activity.
- **Highlights**: "Good morning", quick summary text.

#### 2. Sleep Detail
- **Header**: Sleep Score.
- **Hypnogram**: Custom stacked bar or line chart showing Awake, REM, Light, Deep.
- **Heart Rate**: Line graph overlay or separate chart.
- **Contributors**: Grid of small cards (Efficiency, Restfulness, etc.) with progress bars.

#### 3. Activity Detail
- **Header**: Activity Score.
- **Activity Graph**: Bar chart of 5-min activity classifications.
- **Stats**: Steps, Calories, Walking Equivalency.

## Mobile Conversion
- The app will be a PWA (Progressive Web App).
- Includes `manifest.json` for "Add to Home Screen" capability.
