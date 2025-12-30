export const uiUtils = {
    setRing: (type, score) => {
        const elVal = document.getElementById(`ring-${type}-val`);
        const elScore = document.getElementById(`dash-${type}-score`);
        if (elScore) elScore.textContent = score || '--';
        if (elVal) {
            const offset = 283 - (283 * (score || 0) / 100);
            elVal.style.strokeDashoffset = offset;
        }
    },

    createContributorBar: (label, val, threshold, unit) => {
        const pct = Math.min(100, (val / 100) * 100);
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

    formatDuration: (sec) => {
        const h = Math.floor(sec / 3600);
        const m = Math.floor((sec % 3600) / 60);
        return h > 0 ? `${h}h ${m}m` : `${m}m`;
    },

    ensureFragment: async (id, name) => {
        const el = document.getElementById(id);
        if (!el) return;
        if (el.innerHTML.trim() !== '') return; // Already loaded

        try {
            const res = await fetch(`/static/fragments/${name}.html`);
            if (!res.ok) throw new Error(`Failed to load fragment: ${name}`);
            const html = await res.text();
            el.innerHTML = html;
        } catch (e) {
            console.error(e);
        }
    },

    populateTimeline: (activityData, sleepData) => {
        const timelineEl = document.getElementById('activity-timeline');
        const wrapperEl = document.querySelector('.timeline-wrapper');
        if (!timelineEl || !wrapperEl) return;

        // Clear existing
        timelineEl.innerHTML = '';
        // Clear old markers if any
        wrapperEl.querySelectorAll('.timeline-event').forEach(el => el.remove());

        if (!activityData || !activityData.classes) return;

        // Populate Activity Segments
        const classes = activityData.classes.split('').map(Number);
        classes.forEach(lvl => {
            const seg = document.createElement('div');
            seg.className = `timeline-segment level-${lvl}`;
            timelineEl.appendChild(seg);
        });

        // Add Sleep Markers
        if (sleepData && sleepData.bedtime_start) {
            const startStr = sleepData.bedtime_start;
            let endStr = sleepData.bedtime_end;

            // Calculate end if missing
            if (!endStr && sleepData.total_sleep) {
                const startTime = new Date(startStr);
                const endTime = new Date(startTime.getTime() + sleepData.total_sleep * 1000);
                endStr = endTime.toISOString();
            }

            if (endStr) {
                const addMarker = (isoStr, label) => {
                    const date = new Date(isoStr);
                    const hours = date.getHours();
                    const minutes = date.getMinutes();
                    const totalMinutes = hours * 60 + minutes;
                    const pct = (totalMinutes / 1440) * 100;

                    const marker = document.createElement('div');
                    marker.className = 'timeline-event';
                    marker.style.top = `${pct}%`;
                    marker.innerHTML = `<span class="timeline-event-label">${label}</span>`;
                    wrapperEl.appendChild(marker);
                };

                addMarker(startStr, 'Fell asleep');
                addMarker(endStr, 'Woke up');
            }
        }
    }
};
