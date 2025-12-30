import { api } from '../api.js';
import { uiUtils } from '../ui_utils.js';
import { charts } from '../charts.js';

export const activityScreen = {
    render: async (dateStr) => {
        try {
            await uiUtils.ensureFragment('detail-activity', 'activity');
            const data = await api.fetchActivityDetail(dateStr);

            // Set Hero Score
            const heroScoreEl = document.getElementById('activity-hero-score');
            if (heroScoreEl) heroScoreEl.textContent = data.score || '--';

            charts.renderActivityChart('chart-activity', data.classes);

            const statsEl = document.getElementById('activity-stats');
            statsEl.innerHTML = `
                ${uiUtils.createContributorBar('Steps', data.steps, 10000, '')}
                ${uiUtils.createContributorBar('Cal (Active)', data.active_calories, 500, '')}
                ${uiUtils.createContributorBar('Cal (Total)', data.total_calories, 2000, '')}
            `;
            return data;
        } catch (e) {
            console.error('Error rendering activity screen:', e);
        }
    }
};
