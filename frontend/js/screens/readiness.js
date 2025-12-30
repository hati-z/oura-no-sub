import { api } from '../api.js';
import { uiUtils } from '../ui_utils.js';

export const readinessScreen = {
    render: async (dateStr) => {
        try {
            await uiUtils.ensureFragment('detail-readiness', 'readiness');
            const data = await api.fetchReadinessDetail(dateStr);

            // Set Hero Score
            const heroScoreEl = document.getElementById('readiness-hero-score');
            if (heroScoreEl) heroScoreEl.textContent = data.score || '--';

            const contribEl = document.getElementById('readiness-contributors');
            const c = data.contributors || {};
            contribEl.innerHTML = `
                ${uiUtils.createContributorBar('RHR', c.resting_heart_rate, 0, ' bpm')}
                ${uiUtils.createContributorBar('Sleep', c.previous_night, 80, '')}
                ${uiUtils.createContributorBar('Activity Bal', c.activity_balance, 80, '')}
                ${uiUtils.createContributorBar('Body Temp', c.body_temperature, 90, '')}
                ${uiUtils.createContributorBar('Recovery Idx', c.recovery_index, 80, '')}
            `;

            const statsEl = document.getElementById('readiness-stats');
            statsEl.innerHTML = `
                <div class="contributor-row">
                    <span class="contributor-label">Temp Deviation</span>
                    <span class="contributor-value">${data.temperature_deviation}°</span>
                </div>
            `;
            return data;
        } catch (e) {
            console.error('Error rendering readiness screen:', e);
        }
    }
};
