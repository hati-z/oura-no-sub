export const api = {
    fetchValidDays: async () => {
        const res = await fetch('/api/days');
        if (!res.ok) throw new Error('Failed to fetch valid days');
        return await res.json();
    },

    fetchSummary: async (dateStr) => {
        const res = await fetch(`/api/summary?date_str=${dateStr}`);
        if (!res.ok) throw new Error('Failed to fetch summary');
        return await res.json();
    },

    fetchSleepDetail: async (dateStr) => {
        const res = await fetch(`/api/sleep?date_str=${dateStr}`);
        if (!res.ok) throw new Error('Failed to fetch sleep detail');
        return await res.json();
    },

    fetchActivityDetail: async (dateStr) => {
        const res = await fetch(`/api/activity?date_str=${dateStr}`);
        if (!res.ok) throw new Error('Failed to fetch activity detail');
        return await res.json();
    },

    fetchReadinessDetail: async (dateStr) => {
        const res = await fetch(`/api/readiness?date_str=${dateStr}`);
        if (!res.ok) throw new Error('Failed to fetch readiness detail');
        return await res.json();
    },

    fetchHeartRate: async (dateStr) => {
        const res = await fetch(`/api/heartrate?date_str=${dateStr}`);
        if (!res.ok) throw new Error('Failed to fetch heart rate');
        return await res.json();
    },

    uploadData: async (file) => {
        const formData = new FormData();
        formData.append('file', file);
        const res = await fetch('/api/upload', {
            method: 'POST',
            body: formData
        });
        if (!res.ok) throw new Error('Upload failed');
        return await res.json();
    }
};
