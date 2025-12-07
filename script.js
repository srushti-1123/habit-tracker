// Habit Tracker Application
class HabitTracker {
    constructor() {
        this.habits = this.loadHabits();
        this.currentWeekStart = this.getWeekStart(new Date());
        this.chart = null;
        this.init();
    }

    init() {
        this.renderHabits();
        this.renderGraph();
        this.setupEventListeners();
        this.updateDateRange();
    }

    setupEventListeners() {
        document.getElementById('addHabitBtn').addEventListener('click', () => this.addHabit());
        document.getElementById('habitInput').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.addHabit();
        });
        document.getElementById('prevWeek').addEventListener('click', () => this.navigateWeek(-1));
        document.getElementById('nextWeek').addEventListener('click', () => this.navigateWeek(1));
    }

    getWeekStart(date) {
        const d = new Date(date);
        const day = d.getDay();
        const diff = d.getDate() - day + (day === 0 ? -6 : 1); // Adjust to Monday
        return new Date(d.setDate(diff));
    }

    formatDate(date) {
        return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    }

    updateDateRange() {
        const weekEnd = new Date(this.currentWeekStart);
        weekEnd.setDate(weekEnd.getDate() + 6);
        document.getElementById('dateRange').textContent = 
            `${this.formatDate(this.currentWeekStart)} - ${this.formatDate(weekEnd)}`;
    }

    navigateWeek(direction) {
        const newDate = new Date(this.currentWeekStart);
        newDate.setDate(newDate.getDate() + (direction * 7));
        this.currentWeekStart = this.getWeekStart(newDate);
        this.updateDateRange();
        this.renderGraph();
    }

    loadHabits() {
        const stored = localStorage.getItem('habits');
        return stored ? JSON.parse(stored) : [];
    }

    saveHabits() {
        localStorage.setItem('habits', JSON.stringify(this.habits));
    }

    addHabit() {
        const input = document.getElementById('habitInput');
        const habitName = input.value.trim();
        
        if (!habitName) {
            alert('Please enter a habit name');
            return;
        }

        if (this.habits.some(h => h.name.toLowerCase() === habitName.toLowerCase())) {
            alert('This habit already exists');
            return;
        }

        const habit = {
            id: Date.now(),
            name: habitName,
            completions: {}
        };

        this.habits.push(habit);
        this.saveHabits();
        this.renderHabits();
        this.renderGraph();
        input.value = '';
    }

    deleteHabit(id) {
        if (confirm('Are you sure you want to delete this habit?')) {
            this.habits = this.habits.filter(h => h.id !== id);
            this.saveHabits();
            this.renderHabits();
            this.renderGraph();
        }
    }

    toggleCompletion(habitId, date) {
        const habit = this.habits.find(h => h.id === habitId);
        if (!habit) return;

        const dateStr = date.toISOString().split('T')[0];
        
        if (habit.completions[dateStr]) {
            delete habit.completions[dateStr];
        } else {
            habit.completions[dateStr] = true;
        }

        this.saveHabits();
        this.renderHabits();
        this.renderGraph();
    }

    getWeekDates() {
        const dates = [];
        for (let i = 0; i < 7; i++) {
            const date = new Date(this.currentWeekStart);
            date.setDate(date.getDate() + i);
            dates.push(date);
        }
        return dates;
    }

    renderHabits() {
        const container = document.getElementById('habitsList');
        
        if (this.habits.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <h3>No habits yet</h3>
                    <p>Add your first habit to get started!</p>
                </div>
            `;
            return;
        }

        const weekDates = this.getWeekDates();
        container.innerHTML = this.habits.map(habit => {
            const checkboxes = weekDates.map(date => {
                const dateStr = date.toISOString().split('T')[0];
                const isChecked = habit.completions[dateStr] || false;
                const dayName = date.toLocaleDateString('en-US', { weekday: 'short' });
                const dayNum = date.getDate();
                
                return `
                    <div class="checkbox-container">
                        <input type="checkbox" 
                               id="habit-${habit.id}-${dateStr}"
                               ${isChecked ? 'checked' : ''}
                               onchange="tracker.toggleCompletion(${habit.id}, new Date('${date.toISOString()}'))">
                        <label for="habit-${habit.id}-${dateStr}">
                            ${dayName} ${dayNum}
                        </label>
                    </div>
                `;
            }).join('');

            const completionCount = Object.keys(habit.completions).filter(dateStr => {
                const date = new Date(dateStr);
                return date >= this.currentWeekStart && date < new Date(this.currentWeekStart.getTime() + 7 * 24 * 60 * 60 * 1000);
            }).length;

            return `
                <div class="habit-card">
                    <div class="habit-header">
                        <div class="habit-name">${habit.name}</div>
                        <div class="habit-actions">
                            <button class="btn btn-danger" onclick="tracker.deleteHabit(${habit.id})">Delete</button>
                        </div>
                    </div>
                    ${checkboxes}
                    <div class="habit-stats">
                        Completed: ${completionCount}/7 days this week
                    </div>
                </div>
            `;
        }).join('');
    }

    renderGraph() {
        const ctx = document.getElementById('progressChart').getContext('2d');
        const weekDates = this.getWeekDates();
        const labels = weekDates.map(date => 
            date.toLocaleDateString('en-US', { weekday: 'short', day: 'numeric' })
        );

        const datasets = this.habits.map((habit, index) => {
            const colors = [
                'rgba(102, 126, 234, 1)',
                'rgba(118, 75, 162, 1)',
                'rgba(255, 99, 132, 1)',
                'rgba(54, 162, 235, 1)',
                'rgba(255, 206, 86, 1)',
                'rgba(75, 192, 192, 1)',
                'rgba(153, 102, 255, 1)'
            ];

            const data = weekDates.map(date => {
                const dateStr = date.toISOString().split('T')[0];
                return habit.completions[dateStr] ? 1 : 0;
            });

            return {
                label: habit.name,
                data: data,
                backgroundColor: colors[index % colors.length].replace('1)', '0.6)'),
                borderColor: colors[index % colors.length],
                borderWidth: 2,
                tension: 0.4
            };
        });

        if (this.chart) {
            this.chart.destroy();
        }

        this.chart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: datasets
            },
            options: {
                responsive: true,
                maintainAspectRatio: true,
                aspectRatio: 2,
                plugins: {
                    legend: {
                        position: 'top',
                    },
                    title: {
                        display: true,
                        text: 'Weekly Habit Completion',
                        font: {
                            size: 18
                        }
                    },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                return context.dataset.label + ': ' + 
                                    (context.parsed.y === 1 ? 'Completed ✓' : 'Not completed');
                            }
                        }
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        max: 1,
                        ticks: {
                            stepSize: 1,
                            callback: function(value) {
                                return value === 1 ? 'Done' : '';
                            }
                        },
                        grid: {
                            display: false
                        }
                    },
                    x: {
                        grid: {
                            display: false
                        }
                    }
                }
            }
        });
    }
}

// Initialize the tracker when the page loads
let tracker;
document.addEventListener('DOMContentLoaded', () => {
    tracker = new HabitTracker();
});

