import { api } from '../api.js';
import { uiUtils } from '../ui_utils.js';
import { charts } from '../charts.js';

export const heartRateScreen = {
    render: async (dateStr) => {
        try {
            await uiUtils.ensureFragment('detail-heartrate', 'heartrate');
            const data = await api.fetchHeartRate(dateStr);

            // Render Detail Graph
            charts.renderLineChart('chart-24h-hr', data.points, '#FFFFFF', false, true, 'rgba(231, 76, 60, 0.1)');

            if (data.stats) {
                document.getElementById('hr-hero-val').textContent = data.stats.avg;
                document.getElementById('hr-min').textContent = data.stats.min;
                document.getElementById('hr-max').textContent = data.stats.max;

                // Also update dashboard snippet if visible
                const dashAvg = document.getElementById('dash-hr-avg');
                if (dashAvg) dashAvg.textContent = `${data.stats.avg} bpm`;

                const points = data.points || [];
                const dashPoints = points.filter((_, i) => i % 10 === 0);
                charts.renderLineChart('dash-hr-chart', dashPoints, '#E74C3C', true);
            }
            return data;
        } catch (e) {
            console.error('Error rendering heart rate screen:', e);
        }
    }
};
