const app = {
    currentDate: null,
    validDays: [],
    currentDayIndex: -1,

    // Calendar State
    calendar: {
        viewDate: new Date(),
        isOpen: false
    },

    data: { summary: null, sleep: null, activity: null, readiness: null, heartrate: null },
    charts: {},

    init: async () => {
        await app.fetchValidDays();

        document.getElementById('prev-day').onclick = () => app.navigateIndex(-1);
        document.getElementById('next-day').onclick = () => app.navigateIndex(1);

        // Calendar Events
        const trigger = document.getElementById('date-trigger');
        if (trigger) {
            trigger.onclick = (e) => {
                e.stopPropagation();
                app.toggleCalendar();
            };
        }
        const popup = document.getElementById('calendar-popup');
        if (popup) popup.onclick = (e) => e.stopPropagation();

        document.addEventListener('click', () => {
            if (app.calendar.isOpen && app.toggleCalendar) app.toggleCalendar(false);
        });

        const prevMonth = document.getElementById('cal-prev-month');
        if (prevMonth) prevMonth.onclick = () => app.changeMonth(-1);
        const nextMonth = document.getElementById('cal-next-month');
        if (nextMonth) nextMonth.onclick = () => app.changeMonth(1);
    },

    fetchValidDays: async () => {
        try {
            const res = await fetch('/api/days');
            const days = await res.json();
            if (days && days.length > 0) {
                app.validDays = days;
                app.currentDayIndex = days.length - 1;
                app.setDateByIndex(app.currentDayIndex);
            } else {
                console.error("No valid days found.");
                document.getElementById('date-value').textContent = "No Data";
            }
        } catch (e) { console.error(e); }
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

    fetchAllData: () => {
        app.data = { summary: null, sleep: null, activity: null, readiness: null, heartrate: null };

        document.getElementById('sleep-hero-score').textContent = '--';
        document.getElementById('activity-hero-score').textContent = '--';
        document.getElementById('readiness-hero-score').textContent = '--';
        document.getElementById('hr-hero-val').textContent = '--';

        app.fetchSummary();
        app.fetchHeartRate24h();
    },

    fetchSummary: async () => {
        try {
            const dateStr = app.validDays[app.currentDayIndex];
            const res = await fetch(`/api/summary?date_str=${dateStr}`);
            if (!res.ok) throw new Error('No data');
            const data = await res.json();

            app.data.summary = data;

            app.setRing('ready', data.readiness_score);
            app.setRing('sleep', data.sleep_score);
            app.setRing('activity', data.activity_score);

            document.getElementById('readiness-hero-score').textContent = data.readiness_score || '--';
            document.getElementById('sleep-hero-score').textContent = data.sleep_score || '--';
            document.getElementById('activity-hero-score').textContent = data.activity_score || '--';

        } catch (e) {
            console.log(e);
            app.setRing('ready', 0);
            app.setRing('sleep', 0);
            app.setRing('activity', 0);
        }
    },

    setRing: (type, score) => {
        const elVal = document.getElementById(`ring-${type}-val`);
        const elScore = document.getElementById(`dash-${type}-score`);
        elScore.textContent = score || '--';
        const offset = 283 - (283 * (score || 0) / 100);
        elVal.style.strokeDashoffset = offset;
    },

    showDetail: async (type) => {
        document.getElementById(`detail-${type}`).classList.add('active');
        if (type === 'sleep' && !app.data.sleep) await app.fetchSleepDetail();
        if (type === 'activity' && !app.data.activity) await app.fetchActivityDetail();
        if (type === 'readiness' && !app.data.readiness) await app.fetchReadinessDetail();
        if (type === 'heartrate' && !app.data.heartrate) await app.fetchHeartRate24h();
    },

    hideDetail: (type) => {
        document.getElementById(`detail-${type}`).classList.remove('active');
    },

    fetchSleepDetail: async () => {
        try {
            const dateStr = app.validDays[app.currentDayIndex];
            const res = await fetch(`/api/sleep?date_str=${dateStr}`);
            const data = await res.json();
            app.data.sleep = data;

            app.renderHypnogram(data.hypnogram, data.bedtime_start);
            app.renderSleepPie(data);
            app.renderSleepHR(data.heart_rate_graph);
            app.renderSleepHRV(data.hrv_graph);

            // Update Headers with Avg Stats
            if (data.avg_hr) document.getElementById('sleep-chart-avg-hr').textContent = Math.round(data.avg_hr) + ' bpm';
            if (data.avg_hrv) document.getElementById('sleep-chart-avg-hrv').textContent = Math.round(data.avg_hrv) + ' ms';

            // Format duration
            const fmtDur = (sec) => {
                const h = Math.floor(sec / 3600);
                const m = Math.floor((sec % 3600) / 60);
                return `${h}h ${m}m`;
            };

            // Vitals Grid (Latency moved back)
            document.getElementById('sleep-vitals-grid').innerHTML = `
                <div class="stat-box">
                    <span class="stat-label">Avg SPO2</span>
                    <span class="stat-val">${data.avg_spo2 ? Math.round(data.avg_spo2) + '%' : '--'}</span>
                </div>
                <div class="stat-box">
                    <span class="stat-label">Avg Breath</span>
                    <span class="stat-val">${data.avg_breath ? data.avg_breath.toFixed(1) : '--'}</span>
                    <span class="stat-sub">/min</span>
                </div>
                <div class="stat-box">
                    <span class="stat-label">Avg HRV</span>
                    <span class="stat-val">${data.avg_hrv || '--'}</span>
                    <span class="stat-sub">ms</span>
                </div>
                 <div class="stat-box">
                    <span class="stat-label">Latency</span>
                    <span class="stat-val">${data.latency ? Math.round(data.latency / 60) : '--'}</span>
                    <span class="stat-sub">min</span>
                </div>
            `;

            const contribEl = document.getElementById('sleep-contributors');

            // Format Total Sleep
            const tsH = Math.floor((data.total_sleep || 0) / 3600);
            const tsM = Math.floor(((data.total_sleep || 0) % 3600) / 60);
            const totalSleepStr = `${tsH}h ${tsM}m`;

            // Calculated Width for bar (assuming 9h=100%)
            const totalSleepWidth = Math.min(100, (data.total_sleep / 32400) * 100);

            const totalSleepRow = `
                <div class="contributor-row">
                    <span class="contributor-label">Total Sleep</span>
                    <div class="contributor-bar-bg">
                        <div class="contributor-bar-fill good" style="width: ${totalSleepWidth}%"></div>
                    </div>
                    <span class="contributor-value">${totalSleepStr}</span>
                </div>
            `;

            contribEl.innerHTML = `
                ${totalSleepRow}
                ${app.createContributorBar('Efficiency', data.efficiency, 85, '%')}
                ${app.createContributorBar('Restfulness', data.restfulness, 80, '%')}
                ${app.createContributorBar('Timing', data.contributors?.timing || 0, 80, '')}
            `;
        } catch (e) { console.error(e); }
    },

    fetchActivityDetail: async () => {
        try {
            const dateStr = app.validDays[app.currentDayIndex];
            const res = await fetch(`/api/activity?date_str=${dateStr}`);
            const data = await res.json();
            app.data.activity = data;

            app.renderActivityChart(data.classes);

            const statsEl = document.getElementById('activity-stats');
            statsEl.innerHTML = `
                ${app.createContributorBar('Steps', data.steps, 10000, '')}
                ${app.createContributorBar('Cal (Active)', data.active_calories, 500, '')}
                ${app.createContributorBar('Cal (Total)', data.total_calories, 2000, '')}
             `;
        } catch (e) { console.error(e); }
    },

    fetchReadinessDetail: async () => {
        try {
            const dateStr = app.validDays[app.currentDayIndex];
            const res = await fetch(`/api/readiness?date_str=${dateStr}`);
            const data = await res.json();
            app.data.readiness = data;

            const contribEl = document.getElementById('readiness-contributors');
            const c = data.contributors || {};
            contribEl.innerHTML = `
                ${app.createContributorBar('RHR', c.resting_heart_rate, 0, ' bpm')}
                ${app.createContributorBar('Sleep', c.previous_night, 80, '')}
                ${app.createContributorBar('Activity Bal', c.activity_balance, 80, '')}
                ${app.createContributorBar('Body Temp', c.body_temperature, 90, '')}
                ${app.createContributorBar('Recovery Idx', c.recovery_index, 80, '')}
            `;

            const statsEl = document.getElementById('readiness-stats');
            statsEl.innerHTML = `
                <div class="contributor-row"><span class="contributor-label">Temp Deviation</span><span class="contributor-value">${data.temperature_deviation}°</span></div>
            `;
        } catch (e) { console.error(e); }
    },

    fetchHeartRate24h: async () => {
        try {
            const dateStr = app.validDays[app.currentDayIndex];
            const res = await fetch(`/api/heartrate?date_str=${dateStr}`);
            const data = await res.json();
            app.data.heartrate = data;

            // Render Dashboard Snippet Graph
            app.renderHRChart(data.points, 'dash-hr-chart', true);
            // Render Detail Graph
            app.renderHRChart(data.points, 'chart-24h-hr', false);

            if (data.stats) {
                document.getElementById('dash-hr-avg').textContent = `${data.stats.avg} bpm`;
                document.getElementById('hr-hero-val').textContent = data.stats.avg;
                document.getElementById('hr-min').textContent = data.stats.min;
                document.getElementById('hr-max').textContent = data.stats.max;
            }

        } catch (e) { console.error(e); }
    },

    createContributorBar: (label, val, threshold, unit) => {
        const pct = Math.min(100, (val / 100) * 100); // Usually score is 0-100
        const isGood = val >= threshold;
        const colorClass = isGood ? 'good' : (val >= threshold - 15 ? 'ok' : 'bad');

        return `
            <div class="contributor-row">
                <span class="contributor-label">${label}</span>
                <div class="contributor-bar-bg">
                    <div class="contributor-bar-fill ${colorClass}" style="width: ${pct}%"></div>
                </div>
                <span class="contributor-value">${val}${unit}</span>
            </div>
        `;
    },

    renderHypnogram: (hypnoStr, startTimeStr) => {
        const ctx = document.getElementById('chart-hypno').getContext('2d');
        if (app.charts.hypno) app.charts.hypno.destroy();
        if (!hypnoStr) return;

        const valMap = { 4: 3, 2: 2, 3: 1, 1: 0 }; // Awake=3, REM=2, Light=1, Deep=0
        const rawData = hypnoStr.split('').map(c => parseInt(c));
        const dataPoints = rawData.map(v => valMap[v]);

        // Colors
        const colors = {
            3: '#ffffff', // Awake
            2: '#3498DB', // REM
            1: '#2980B9', // Light
            0: '#1A5276'  // Deep
        };

        // Time Labels
        const labels = [];
        let startTs = 0;
        if (startTimeStr) {
            const d = new Date(startTimeStr);
            startTs = d.getTime();
        }

        // 5 min intervals
        for (let i = 0; i < dataPoints.length; i++) {
            if (i % 12 === 0 && startTs) {
                const t = new Date(startTs + i * 5 * 60000);
                labels.push(`${t.getHours()}:${t.getMinutes() < 10 ? '0' : ''}${t.getMinutes()}`);
            } else {
                labels.push('');
            }
        }

        app.charts.hypno = new Chart(ctx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [{
                    data: dataPoints,
                    stepped: true,
                    fill: true,
                    pointRadius: 0,
                    borderWidth: 2,
                    borderColor: '#fff', // Fallback
                    segment: {
                        borderColor: ctx => colors[ctx.p0.parsed.y] || '#fff',
                        backgroundColor: ctx => (colors[ctx.p0.parsed.y] || '#fff') + '80' // Semi-transparent fill
                    }
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    x: {
                        display: true,
                        grid: { display: false },
                        ticks: {
                            maxTicksLimit: 6,
                            color: '#888',
                            font: { size: 10 },
                            autoSkip: false,
                            maxRotation: 0
                        }
                    },
                    y: {
                        display: true,
                        min: -0.5, max: 3.5,
                        grid: { color: '#333' },
                        ticks: {
                            callback: (val) => {
                                if (val === 3) return 'Awake';
                                if (val === 2) return 'REM';
                                if (val === 1) return 'Light';
                                if (val === 0) return 'Deep';
                                return '';
                            },
                            color: '#888',
                            font: { size: 10 }
                        }
                    }
                },
                plugins: { legend: { display: false } }
            }
        });
    },

    renderActivityChart: (classes) => {
        const ctx = document.getElementById('chart-activity').getContext('2d');
        if (app.charts.act) app.charts.act.destroy();
        if (!classes) return;

        const data = classes.split('').map(c => parseInt(c));
        const labels = data.map((_, i) => i);

        app.charts.act = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: labels,
                datasets: [{
                    data: data,
                    backgroundColor: (c) => {
                        const v = c.raw;
                        if (v >= 3) return '#E67E22';
                        if (v >= 2) return '#F39C12';
                        return '#34495E';
                    },
                    barThickness: 'flex',
                    categoryPercentage: 1.0,
                    barPercentage: 1.0
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: { x: { display: false }, y: { display: false } },
                plugins: { legend: { display: false } }
            }
        });
    },

    renderHRChart: (points, canvasId, isDash) => {
        const ctx = document.getElementById(canvasId).getContext('2d');
        if (app.charts[canvasId]) app.charts[canvasId].destroy();

        if (!points || points.length === 0) return;

        const density = isDash ? 10 : 1;
        const labels = points.filter((_, i) => i % density === 0).map(p => {
            const d = new Date(p.timestamp);
            return `${d.getHours()}:${d.getMinutes()}`;
        });
        const data = points.filter((_, i) => i % density === 0).map(p => p.bpm);

        app.charts[canvasId] = new Chart(ctx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [{
                    data: data,
                    borderColor: isDash ? '#E74C3C' : '#FFFFFF',
                    borderWidth: 2,
                    pointRadius: 0,
                    tension: 0.4,
                    fill: !isDash,
                    backgroundColor: 'rgba(231, 76, 60, 0.1)'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    x: { display: false },
                    y: { display: !isDash, grid: { color: '#333' } }
                },
                plugins: { legend: { display: false } }
            }
        });
    },

    renderSleepPie: (data) => {
        const ctx = document.getElementById('chart-stages-pie').getContext('2d');
        if (app.charts.sleepPie) app.charts.sleepPie.destroy();

        if (!data) return;
        const total = data.total_sleep || 1;

        // Helper
        const fmt = (v) => {
            const h = Math.floor(v / 3600);
            const m = Math.floor((v % 3600) / 60);
            return h > 0 ? `${h}h ${m}m` : `${m}m`;
        }

        // Values
        const values = [data.awake_time, data.rem_sleep, data.light_sleep, data.deep_sleep];
        const colors = ['#ffffff', '#3498DB', '#2980B9', '#1A5276'];

        // Labels for Legend (Name + Duration)
        const labels = [
            `Awake  ${fmt(data.awake_time)}`,
            `REM    ${fmt(data.rem_sleep)}`,
            `Light  ${fmt(data.light_sleep)}`,
            `Deep   ${fmt(data.deep_sleep)}`
        ];

        app.charts.sleepPie = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: labels,
                datasets: [{
                    data: values,
                    backgroundColor: colors,
                    borderWidth: 0,
                    hoverOffset: 4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                cutout: '70%',
                plugins: {
                    legend: {
                        display: true,
                        position: 'right',
                        labels: {
                            color: '#ffffff', // User requested white
                            boxWidth: 8,
                            font: {
                                size: 11,
                                family: "'Inter', sans-serif",
                                weight: 400
                            },
                            padding: 10,
                            generateLabels: (chart) => {
                                const ds = chart.data.datasets[0];
                                return chart.data.labels.map((l, i) => ({
                                    text: l,
                                    fillStyle: ds.backgroundColor[i],
                                    hidden: false,
                                    index: i,
                                    fontColor: '#fff'
                                }));
                            }
                        }
                    },
                    tooltip: {
                        callbacks: {
                            label: (ctx) => {
                                const val = ctx.raw;
                                const h = Math.floor(val / 3600);
                                const m = Math.floor((val % 3600) / 60);
                                return ` ${h}h ${m}m (${Math.round(val / total * 100)}%)`;
                            }
                        }
                    }
                }
            }
        });
    },

    renderSleepHR: (hrData) => {
        const ctx = document.getElementById('chart-sleep-hr').getContext('2d');
        if (app.charts.sleepHr) app.charts.sleepHr.destroy();

        if (!hrData || !hrData.items) return;

        const items = hrData.items.map(x => x === null ? NaN : x);
        const labels = items.map((_, i) => i);

        app.charts.sleepHr = new Chart(ctx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [{
                    label: 'HR',
                    data: items,
                    borderColor: '#E74C3C',
                    borderWidth: 2,
                    pointRadius: 0,
                    tension: 0.4,
                    fill: true,
                    backgroundColor: 'rgba(231, 76, 60, 0.1)'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    x: { display: false },
                    y: { display: true, grid: { color: '#333' } }
                },
                plugins: { legend: { display: false } }
            }
        });
    },

    renderSleepHRV: (hrvData) => {
        const ctx = document.getElementById('chart-sleep-hrv').getContext('2d');
        if (app.charts.sleepHrv) app.charts.sleepHrv.destroy();

        if (!hrvData || !hrvData.items) return;

        const items = hrvData.items.map(x => x === null ? NaN : x);
        const labels = items.map((_, i) => i);

        app.charts.sleepHrv = new Chart(ctx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [{
                    label: 'HRV',
                    data: items,
                    borderColor: '#9B59B6',
                    borderWidth: 1.5,
                    pointRadius: 0,
                    tension: 0.4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    x: { display: false },
                    y: { display: true, grid: { color: '#333' } }
                },
                plugins: { legend: { display: false } }
            }
        });
    },

    // Calendar Logic
    toggleCalendar: (forceState) => {
        const popup = document.getElementById('calendar-popup');
        const newState = forceState !== undefined ? forceState : !app.calendar.isOpen;
        app.calendar.isOpen = newState;

        if (newState) {
            popup.classList.add('active');
            // Init view date to current selected date
            if (app.currentDate) {
                app.calendar.viewDate = new Date(app.currentDate);
            } else {
                app.calendar.viewDate = new Date();
            }
            app.calendar.viewDate.setDate(1); // Set to 1st
            app.renderCalendar();
        } else {
            popup.classList.remove('active');
        }
    },

    changeMonth: (dir) => {
        app.calendar.viewDate.setMonth(app.calendar.viewDate.getMonth() + dir);
        app.renderCalendar();
    },

    renderCalendar: () => {
        const y = app.calendar.viewDate.getFullYear();
        const m = app.calendar.viewDate.getMonth();
        const firstDay = new Date(y, m, 1).getDay();
        const daysInMonth = new Date(y, m + 1, 0).getDate();

        // Update Header
        const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
        document.getElementById('cal-month-year').textContent = `${monthNames[m]} ${y}`;

        const grid = document.getElementById('cal-grid');
        grid.innerHTML = '';

        // Empty slots
        for (let i = 0; i < firstDay; i++) {
            const div = document.createElement('div');
            div.className = 'cal-day empty';
            grid.appendChild(div);
        }

        // Days
        for (let d = 1; d <= daysInMonth; d++) {
            const div = document.createElement('div');
            div.className = 'cal-day';
            div.textContent = d;

            // Check validity
            // Construct string YYYY-MM-DD
            const mm = (m + 1).toString().padStart(2, '0');
            const dd = d.toString().padStart(2, '0');
            const dateStr = `${y}-${mm}-${dd}`;

            const dayIndex = app.validDays.indexOf(dateStr);
            const isValid = dayIndex !== -1;

            // Check selected
            const isSelected = app.currentDate &&
                app.currentDate.getFullYear() === y &&
                app.currentDate.getMonth() === m &&
                app.currentDate.getDate() === d;

            if (isValid) {
                div.classList.add('valid');
                div.onclick = () => {
                    app.currentDayIndex = dayIndex;
                    app.setDateByIndex(dayIndex);
                    app.toggleCalendar(false);
                };
            }
            if (isSelected) {
                div.classList.add('selected');
            }

            grid.appendChild(div);
        }
    }
};

app.init();
