import { api } from './api.js';
import { uiUtils } from './ui_utils.js';
import { Calendar } from './calendar.js';
import { sleepScreen } from './screens/sleep.js';
import { activityScreen } from './screens/activity.js';
import { readinessScreen } from './screens/readiness.js';
import { heartRateScreen } from './screens/heartrate.js';

const app = {
    currentDate: null,
    validDays: [],
    currentDayIndex: -1,
    calendar: null,
    data: { summary: null, sleep: null, activity: null, readiness: null, heartrate: null },

    init: async () => {
        try {
            app.validDays = await api.fetchValidDays();

            if (app.validDays && app.validDays.length > 0) {
                app.currentDayIndex = app.validDays.length - 1;
                app.setDateByIndex(app.currentDayIndex);
            } else {
                console.error("No valid days found.");
                document.getElementById('date-value').textContent = "No Data";
            }

            // UI Events
            document.getElementById('prev-day').onclick = () => app.navigateIndex(-1);
            document.getElementById('next-day').onclick = () => app.navigateIndex(1);

            app.calendar = new Calendar((dateStr, index) => {
                app.currentDayIndex = index;
                app.setDateByIndex(index);
            });
            app.calendar.setValidDays(app.validDays);

            const trigger = document.getElementById('date-trigger');
            if (trigger) {
                trigger.onclick = (e) => {
                    e.stopPropagation();
                    app.calendar.toggle();
                };
            }

            // Expose app to window for inline onclick handlers
            window.app = app;

        } catch (e) {
            console.error('Initialization error:', e);
        }
    },

    navigateIndex: (direction) => {
        const newIndex = app.currentDayIndex + direction;
        if (newIndex >= 0 && newIndex < app.validDays.length) {
            app.currentDayIndex = newIndex;
            app.setDateByIndex(newIndex);
        }
    },

    setDateByIndex: (index) => {
        const dateStr = app.validDays[index];
        const parts = dateStr.split('-');
        const localDate = new Date(parts[0], parts[1] - 1, parts[2]);

        app.currentDate = localDate;
        app.updateDateDisplay();
        if (app.calendar) app.calendar.setCurrentDate(localDate);
        app.fetchAllData();
    },

    updateDateDisplay: () => {
        if (!app.currentDate) return;

        document.getElementById('prev-day').style.opacity = app.currentDayIndex <= 0 ? 0.3 : 1;
        document.getElementById('next-day').style.opacity = app.currentDayIndex >= app.validDays.length - 1 ? 0.3 : 1;

        const weekday = app.currentDate.toLocaleDateString('en-US', { weekday: 'long' });
        document.getElementById('day-label').textContent = weekday;
        document.getElementById('date-value').textContent = app.currentDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    },

    fetchAllData: async () => {
        app.data = { summary: null, sleep: null, activity: null, readiness: null, heartrate: null };

        // Reset scores
        ['sleep', 'activity', 'readiness', 'hr-hero'].forEach(id => {
            const el = document.getElementById(`${id}-score`) || document.getElementById(id);
            if (el) el.textContent = '--';
        });

        const dateStr = app.validDays[app.currentDayIndex];

        // Fetch summary
        try {
            const summary = await api.fetchSummary(dateStr);
            app.data.summary = summary;

            uiUtils.setRing('ready', summary.readiness_score);
            uiUtils.setRing('sleep', summary.sleep_score);
            uiUtils.setRing('activity', summary.activity_score);

        } catch (e) {
            console.error('Summary fetch error:', e);
            ['ready', 'sleep', 'activity'].forEach(t => uiUtils.setRing(t, 0));
        }

        // Fetch HR for dashboard
        try {
            const hrData = await api.fetchHeartRate(dateStr);
            app.data.heartrate = hrData;
            if (hrData.stats) {
                document.getElementById('dash-hr-avg').textContent = `${hrData.stats.avg} bpm`;

                // Fetch sleep data to get sleep period for coloring
                let sleepPeriod = null;
                try {
                    const sleepData = await api.fetchSleepDetail(dateStr);
                    if (sleepData && sleepData.bedtime_start) {
                        sleepPeriod = {
                            bedtime_start: sleepData.bedtime_start,
                            bedtime_end: sleepData.bedtime_start // We'll calculate end from duration
                        };

                        // Calculate bedtime_end from bedtime_start + total_sleep
                        if (sleepData.total_sleep) {
                            const startTime = new Date(sleepData.bedtime_start);
                            const endTime = new Date(startTime.getTime() + sleepData.total_sleep * 1000);
                            sleepPeriod.bedtime_end = endTime.toISOString();
                        }
                    }
                } catch (e) {
                    console.log('Sleep data not available for HR chart coloring');
                }

                // Render the dashboard HR chart with sleep period data
                const points = hrData.points || [];
                const dashPoints = points.filter((_, i) => i % 10 === 0);
                import('./charts.js').then(({ charts }) => {
                    charts.renderLineChart('dash-hr-chart', dashPoints, '#E74C3C', true, false, 'transparent', sleepPeriod);
                });
            }
        } catch (e) {
            console.error('Dash HR error:', e);
        }

        // Fetch Activity for Timeline
        try {
            const activityData = await api.fetchActivityDetail(dateStr);
            app.data.activity = activityData;

            // Re-fetch sleep if not already fetched for HR coloring above
            let sleepData = app.data.sleep;
            if (!sleepData) {
                try {
                    sleepData = await api.fetchSleepDetail(dateStr);
                    app.data.sleep = sleepData;
                } catch (e) { }
            }

            uiUtils.populateTimeline(activityData, sleepData);
        } catch (e) {
            console.error('Timeline error:', e);
        }
    },

    showDetail: async (type) => {
        document.getElementById(`detail-${type}`).classList.add('active');
        const dateStr = app.validDays[app.currentDayIndex];

        if (type === 'sleep') app.data.sleep = await sleepScreen.render(dateStr);
        if (type === 'activity') app.data.activity = await activityScreen.render(dateStr);
        if (type === 'readiness') app.data.readiness = await readinessScreen.render(dateStr);
        // Always render heartrate detail since render() populates the HTML fragment
        if (type === 'heartrate') app.data.heartrate = await heartRateScreen.render(dateStr);
    },

    hideDetail: (type) => {
        document.getElementById(`detail-${type}`).classList.remove('active');
    },

    reloadData: async () => {
        console.log('Reloading data...');
        try {
            await api.reloadData();
            app.validDays = await api.fetchValidDays();

            if (app.validDays && app.validDays.length > 0) {
                app.currentDayIndex = app.validDays.length - 1;
                app.setDateByIndex(app.currentDayIndex);
                app.calendar.setValidDays(app.validDays);
                app.calendar.render();
            } else {
                console.error("No valid days found after reload.");
                document.getElementById('date-value').textContent = "No Data";
            }
        } catch (e) {
            console.error('Failed to reload data:', e);
        }
    }
};

app.init();
export default app;
