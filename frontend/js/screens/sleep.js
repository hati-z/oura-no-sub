import { api } from '../api.js';
import { uiUtils } from '../ui_utils.js';
import { charts } from '../charts.js';

export const sleepScreen = {
    render: async (dateStr) => {
        try {
            await uiUtils.ensureFragment('detail-sleep', 'sleep');
            const data = await api.fetchSleepDetail(dateStr);

            // Set Hero Score
            const heroScoreEl = document.getElementById('sleep-hero-score');
            if (heroScoreEl) heroScoreEl.textContent = data.score || '--';

            charts.renderHypnogram('chart-hypno', data.hypnogram, data.bedtime_start);
            charts.renderSleepPie('chart-stages-pie', data);
            charts.renderLineChart('chart-sleep-hr', data.heart_rate_graph.items, '#E74C3C', false, true, 'rgba(231, 76, 60, 0.1)');
            charts.renderLineChart('chart-sleep-hrv', data.hrv_graph.items, '#9B59B6', false);

            if (data.avg_hr) document.getElementById('sleep-chart-avg-hr').textContent = Math.round(data.avg_hr) + ' bpm';
            if (data.avg_hrv) document.getElementById('sleep-chart-avg-hrv').textContent = Math.round(data.avg_hrv) + ' ms';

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

            const tsH = Math.floor((data.total_sleep || 0) / 3600);
            const tsM = Math.floor(((data.total_sleep || 0) % 3600) / 60);
            const totalSleepStr = `${tsH}h ${tsM}m`;
            const totalSleepWidth = Math.min(100, (data.total_sleep / 32400) * 100);

            const contribEl = document.getElementById('sleep-contributors');
            contribEl.innerHTML = `
                <div class="contributor-row">
                    <span class="contributor-label">Total Sleep</span>
                    <div class="contributor-bar-bg">
                        <div class="contributor-bar-fill good" style="width: ${totalSleepWidth}%"></div>
                    </div>
                    <span class="contributor-value">${totalSleepStr}</span>
                </div>
                ${uiUtils.createContributorBar('Efficiency', data.efficiency, 85, '%')}
                ${uiUtils.createContributorBar('Restfulness', data.restfulness, 80, '%')}
                ${uiUtils.createContributorBar('Timing', data.contributors?.timing || 0, 80, '')}
            `;

            return data;
        } catch (e) {
            console.error('Error rendering sleep screen:', e);
        }
    }
};
