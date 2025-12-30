# Frontend Design - Oura Web/Mobile App

## Overview
A responsive web application that mimics the premium "Oura Membership" experiences. It interacts with the backend to display analysis of Oura Ring data.

## Architecture

### Backend (`server/`)
- **Technology**: FastAPI (Python)
- **Endpoints**:
    - `/api/days`: Returns list of valid dates for the calendar.
    - `/api/summary?date=YYYY-MM-DD`: Returns main readiness, sleep, and activity scores.
    - `/api/sleep?date=YYYY-MM-DD`: Returns detailed sleep data (hypnogram, HR graph, HRV graph, vitals).
    - `/api/activity?date=YYYY-MM-DD`: Returns activity class graph, steps, calories.
    - `/api/readiness?date=YYYY-MM-DD`: Returns readiness contributors, temperature deviation.
    - `/api/heartrate?date=YYYY-MM-DD`: Returns 24h heart rate data points and stats (min/max/avg).

### Frontend (`frontend/`)

The frontend is built with **Vanilla HTML/JS/CSS** using a modular architecture to ensure maintainability and performance.

#### **Directory Structure**
- `index.html`: The core application shell.
- `js/`: Modularized JavaScript (ES Modules).
    - `main.js`: Setup and application state.
    - `api.js`: Backend communication services.
    - `calendar.js`: Date selection logic.
    - `charts.js`: Shared graphing utilities (Chart.js wrapper).
    - `ui_utils.js`: Common UI components (rings, bars).
    - `screens/`: Logic for individual overlay views (Sleep, Activity, etc.).
- `css/`: Component-based stylesheets.
    - `main.css`: Entry point importing all modules.
    - `variables.css`: Design tokens and colors.
    - `base.css`: Global reset and typography.
    - `layout.css`: Header and dashboard structure.
    - `components/`: Styles for specific UI elements (rings, cards, calendar).
- `fragments/`: HTML components (lazy-loaded overlays).
    - Screen-specific HTML (e.g., `sleep.html`, `activity.html`) is loaded on demand.
- `assets/`: Static media assets (icons, images).

#### **Core Technologies**
- **JavaScript**: ES Modules for clean separation of concerns.
- **HTML**: Lazy-loading fragments to keep the initial payload light.
- **Charts**: `Chart.js 4.x` for high-performance visualizations.
- **Theme**: "Oura Dark" (Dark styling, Inter font, custom gradients).


## UI / UX Design

### Header & Navigation
- **Date Navigation**:
    - "Today" / Date display is clickable.
    - Opens a **Calendar Popup** to select any available date.
    - Dates with valid data are highlighted in the calendar.
- **Arrows**: Left/Right arrows for quick day-by-day navigation.

### Views

#### 1. Dashboard (Home)
- **Three Pillars**: Large circular progress rings for Readiness, Sleep, and Activity.
    - **Readiness**: Gradient Green.
    - **Sleep**: Gradient Blue/Purple.
    - **Activity**: Gradient Orange.
- **24h Heart Rate**: A small snippet line chart showing the day's heart rate trend.
- **Summary Card**: Textual summary of the day.

#### 2. Sleep Detail Overlay
- **Hero Score**: Large Sleep Score.
- **Key Metrics**: Bar charts for Total Sleep, Efficiency, Restfulness, Timing.
- **Hypnogram**:
    - A step-line chart visualizing sleep stages (Awake, REM, Light, Deep) over time.
    - Color-coded segments (White=Awake, Bright Blue=REM, Blue=Light, Dark Blue=Deep).
- **Sleep Distribution**: A Doughnut chart showing the percentage of time in each stage.
- **Vitals**: Grid showing Avg HR, HRV, Breath Rate, SpO2, Latency.
- **Charts**:
    - **Heart Rate**: Line chart of HR during sleep (Red).
    - **HRV**: Line chart of HRV during sleep (Purple).

#### 3. Activity Detail Overlay
- **Hero Score**: Activity Score.
- **Daily Movement**: Bar chart showing activity intensity over the day (5-min intervals).
    - Colored by intensity (High=Orange, Medium=Yellow, Low=Grey).
- **Stats**: Total active calories, steps, total calories.

#### 4. Readiness Detail Overlay
- **Hero Score**: Readiness Score.
- **Contributors**: Bar charts for RHR, Sleep Balance, Activity Balance, Body Temp, Recovery Index.
- **Stats**: Temperature Deviation.

#### 5. Heart Rate Detail Overlay
- **Hero Stat**: Average BPM.
- **Graph**: Full 24h Heart Rate line chart.
- **Stats**: Low / High BPM for the day.

## Visualization Details (Chart.js)
- **Gradients**: Custom canvas gradients used for ring progress.
- **Interactivity**: Charts support tooltips for precise values.
- **Responsive**: Charts resize automatically to fit mobile or desktop screens.
