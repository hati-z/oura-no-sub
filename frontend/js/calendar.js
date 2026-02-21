export class Calendar {
    constructor(onDateSelect) {
        this.viewDate = new Date();
        this.isOpen = false;
        this.validDays = [];
        this.currentDate = null;
        this.onDateSelect = onDateSelect;

        this.popup = document.getElementById('calendar-popup');
        this.prevMonthBtn = document.getElementById('cal-prev-month');
        this.nextMonthBtn = document.getElementById('cal-next-month');
        this.grid = document.getElementById('cal-grid');
        this.monthYearLabel = document.getElementById('cal-month-year');

        this.init();
    }

    init() {
        if (this.prevMonthBtn) this.prevMonthBtn.onclick = () => this.changeMonth(-1);
        if (this.nextMonthBtn) this.nextMonthBtn.onclick = () => this.changeMonth(1);

        document.addEventListener('click', (e) => {
            if (this.isOpen && !this.popup.contains(e.target) && !document.getElementById('date-trigger').contains(e.target)) {
                this.toggle(false);
            }
        });
    }

    setValidDays(days) {
        console.log("Calendar: setValidDays", days);
        this.validDays = days;
        if (this.isOpen) this.render();
    }

    setCurrentDate(date) {
        console.log("Calendar: setCurrentDate", date);
        this.currentDate = date;
        if (this.isOpen) this.render();
    }

    toggle(force) {
        this.isOpen = force !== undefined ? force : !this.isOpen;
        if (this.isOpen) {
            this.popup.classList.add('active');
            this.viewDate = this.currentDate ? new Date(this.currentDate) : new Date();
            this.viewDate.setDate(1);
            this.render();
        } else {
            this.popup.classList.remove('active');
        }
    }

    changeMonth(dir) {
        this.viewDate.setMonth(this.viewDate.getMonth() + dir);
        this.render();
    }

    render() {
        const y = this.viewDate.getFullYear();
        const m = this.viewDate.getMonth();
        const firstDay = new Date(y, m, 1).getDay();
        const daysInMonth = new Date(y, m + 1, 0).getDate();
        console.log(`Calendar: rendering ${y}-${m + 1}, validDays count: ${this.validDays.length}`);

        const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
        this.monthYearLabel.textContent = `${monthNames[m]} ${y}`;

        this.grid.innerHTML = '';

        for (let i = 0; i < firstDay; i++) {
            const div = document.createElement('div');
            div.className = 'cal-day empty';
            this.grid.appendChild(div);
        }

        for (let d = 1; d <= daysInMonth; d++) {
            const div = document.createElement('div');
            div.className = 'cal-day';
            div.textContent = d;

            const mm = (m + 1).toString().padStart(2, '0');
            const dd = d.toString().padStart(2, '0');
            const dateStr = `${y}-${mm}-${dd}`;

            const dayIndex = this.validDays.indexOf(dateStr);
            const isValid = dayIndex !== -1;
            if (isValid) console.log(`Calendar: marking ${dateStr} as valid`);

            const isSelected = this.currentDate &&
                this.currentDate.getFullYear() === y &&
                this.currentDate.getMonth() === m &&
                this.currentDate.getDate() === d;

            if (isValid) {
                div.classList.add('valid');
                div.onclick = () => {
                    this.onDateSelect(dateStr, dayIndex);
                    this.toggle(false);
                };
            }
            if (isSelected) div.classList.add('selected');

            this.grid.appendChild(div);
        }
    }
}
