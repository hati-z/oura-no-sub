export const charts = {
    instances: {},

    renderHypnogram: (canvasId, hypnoStr, startTimeStr) => {
        const ctx = document.getElementById(canvasId).getContext('2d');
        if (charts.instances[canvasId]) charts.instances[canvasId].destroy();
        if (!hypnoStr) return;

        const valMap = { 4: 3, 2: 2, 3: 1, 1: 0 };
        const rawData = hypnoStr.split('').map(c => parseInt(c));
        const dataPoints = rawData.map(v => valMap[v]);

        const colors = { 3: '#ffffff', 2: '#3498DB', 1: '#2980B9', 0: '#1A5276' };

        const labels = [];
        let startTs = 0;
        if (startTimeStr) {
            const d = new Date(startTimeStr);
            startTs = d.getTime();
        }

        for (let i = 0; i < dataPoints.length; i++) {
            if (i % 12 === 0 && startTs) {
                const t = new Date(startTs + i * 5 * 60000);
                labels.push(`${t.getHours()}:${t.getMinutes() < 10 ? '0' : ''}${t.getMinutes()}`);
            } else {
                labels.push('');
            }
        }

        charts.instances[canvasId] = new Chart(ctx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [{
                    data: dataPoints,
                    stepped: true,
                    fill: true,
                    pointRadius: 0,
                    borderWidth: 2,
                    borderColor: '#fff',
                    segment: {
                        borderColor: ctx => colors[ctx.p0.parsed.y] || '#fff',
                        backgroundColor: ctx => (colors[ctx.p0.parsed.y] || '#fff') + '80'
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
                        ticks: { maxTicksLimit: 6, color: '#888', font: { size: 10 }, autoSkip: false, maxRotation: 0 }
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
                            color: '#888', font: { size: 10 }
                        }
                    }
                },
                plugins: { legend: { display: false } }
            }
        });
    },

    renderActivityChart: (canvasId, classes) => {
        const ctx = document.getElementById(canvasId).getContext('2d');
        if (charts.instances[canvasId]) charts.instances[canvasId].destroy();
        if (!classes) return;

        const data = classes.split('').map(c => parseInt(c));
        const labels = data.map((_, i) => i);

        charts.instances[canvasId] = new Chart(ctx, {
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

    renderLineChart: (canvasId, dataPoints, borderColor, isDash, fill = false, backgroundColor = 'transparent', sleepPeriod = null) => {
        const ctx = document.getElementById(canvasId).getContext('2d');
        if (charts.instances[canvasId]) charts.instances[canvasId].destroy();

        if (!dataPoints || dataPoints.length === 0) return;

        // Generate labels - use timestamps if available, otherwise just indices
        const labels = dataPoints.map((p, i) => {
            if (typeof p === 'object' && p !== null && p.timestamp) {
                const date = new Date(p.timestamp);
                // Show labels every ~4 hours to avoid crowding
                if (i % Math.floor(dataPoints.length / 6) === 0) {
                    let hours = date.getHours();
                    const minutes = date.getMinutes();
                    const ampm = hours >= 12 ? 'pm' : 'am';
                    hours = hours % 12 || 12; // Convert to 12-hour format
                    const minuteStr = minutes < 10 ? '0' + minutes : minutes;
                    return `${hours}:${minuteStr}${ampm}`;
                }
                return '';
            }
            return i;
        });

        // Handle both object format {bpm: value} and plain number/null format
        const values = dataPoints.map(p => {
            if (typeof p === 'object' && p !== null && p.bpm !== undefined) {
                return p.bpm;
            }
            return p === null ? NaN : p;
        });

        // Parse sleep period if provided
        let sleepStart = null;
        let sleepEnd = null;
        if (sleepPeriod && sleepPeriod.bedtime_start && sleepPeriod.bedtime_end) {
            sleepStart = new Date(sleepPeriod.bedtime_start).getTime();
            sleepEnd = new Date(sleepPeriod.bedtime_end).getTime();
        }

        // Define colors
        const awakeColor = borderColor;
        const sleepColor = '#3498DB'; // Cool blue for sleep periods

        // Create dataset config
        const datasetConfig = {
            data: values,
            borderWidth: 2,
            pointRadius: 0,
            tension: 0.4,
            fill: fill,
            backgroundColor: backgroundColor
        };

        // If we have sleep period data and timestamps, use segment styling
        const hasTimestamps = dataPoints.length > 0 &&
            typeof dataPoints[0] === 'object' &&
            dataPoints[0] !== null &&
            dataPoints[0].timestamp !== undefined;

        if (sleepStart && sleepEnd && hasTimestamps) {
            datasetConfig.borderColor = awakeColor; // Default color
            datasetConfig.segment = {
                borderColor: ctx => {
                    const idx = ctx.p0DataIndex;
                    if (dataPoints[idx] && dataPoints[idx].timestamp) {
                        const ts = new Date(dataPoints[idx].timestamp).getTime();
                        if (ts >= sleepStart && ts <= sleepEnd) {
                            return sleepColor;
                        }
                    }
                    return awakeColor;
                }
            };
        } else {
            // No sleep period data, use single color
            datasetConfig.borderColor = borderColor;
        }

        charts.instances[canvasId] = new Chart(ctx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [datasetConfig]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    x: {
                        display: isDash,
                        grid: { display: false },
                        ticks: {
                            color: '#888',
                            font: { size: 9 },
                            maxRotation: 0,
                            autoSkip: false
                        }
                    },
                    y: { display: !isDash, grid: { color: '#333' } }
                },
                plugins: { legend: { display: false } }
            }
        });
    },

    renderSleepPie: (canvasId, data) => {
        const ctx = document.getElementById(canvasId).getContext('2d');
        if (charts.instances[canvasId]) charts.instances[canvasId].destroy();

        if (!data) return;
        const total = data.total_sleep || 1;

        const fmt = (v) => {
            const h = Math.floor(v / 3600);
            const m = Math.floor((v % 3600) / 60);
            return h > 0 ? `${h}h ${m}m` : `${m}m`;
        }

        const values = [data.awake_time, data.rem_sleep, data.light_sleep, data.deep_sleep];
        const colors = ['#ffffff', '#3498DB', '#2980B9', '#1A5276'];
        const labels = [
            `Awake  ${fmt(data.awake_time)}`,
            `REM    ${fmt(data.rem_sleep)}`,
            `Light  ${fmt(data.light_sleep)}`,
            `Deep   ${fmt(data.deep_sleep)}`
        ];

        charts.instances[canvasId] = new Chart(ctx, {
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
                            color: '#ffffff',
                            boxWidth: 8,
                            font: { size: 11, family: "'Inter', sans-serif", weight: 400 },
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
    }
};
