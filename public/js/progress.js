document.addEventListener('DOMContentLoaded', () => {
  const endDateInput = document.getElementById('weekEndDate');
  const todayKey = window.StrideLog.getTodayDateKey();
  endDateInput.value = todayKey;

  endDateInput.addEventListener('change', () => {
    if (endDateInput.value) {
      loadWeeklyProgress(endDateInput.value);
    }
  });

  loadWeeklyProgress(todayKey);
});

async function loadWeeklyProgress(endDateKey) {
  const loadingEl = document.getElementById('progressLoading');
  const emptyEl = document.getElementById('progressEmpty');
  const contentEl = document.getElementById('progressContent');
  const rangeLabel = document.getElementById('weekRangeLabel');

  loadingEl.classList.remove('hidden');
  emptyEl.classList.add('hidden');
  contentEl.classList.add('hidden');

  try {
    const data = await window.FitnessAPI.getWeeklyStats(endDateKey);
    const { startDateKey, days, totals, averages } = data;

    rangeLabel.textContent = `${window.StrideLog.formatDateKey(startDateKey)} – ${window.StrideLog.formatDateKey(data.endDateKey)}`;

    loadingEl.classList.add('hidden');

    const hasAnyActivity =
      totals.steps > 0 || totals.durationMinutes > 0 || totals.workoutCount > 0;

    if (!hasAnyActivity) {
      emptyEl.classList.remove('hidden');
      return;
    }

    document.getElementById('weekTotalSteps').textContent =
      window.StrideLog.formatNumber(totals.steps);
    document.getElementById('weekAvgSteps').textContent =
      `Avg ${window.StrideLog.formatNumber(averages.stepsPerDay)} / day`;

    document.getElementById('weekTotalMinutes').textContent =
      `${window.StrideLog.formatNumber(totals.durationMinutes)} min`;
    document.getElementById('weekAvgMinutes').textContent =
      `Avg ${window.StrideLog.formatNumber(averages.minutesPerDay)} min / day`;

    document.getElementById('weekTotalCalories').textContent =
      `${window.StrideLog.formatNumber(totals.caloriesBurned)} kcal`;
    document.getElementById('weekAvgCalories').textContent =
      `Avg ${window.StrideLog.formatNumber(averages.caloriesPerDay)} kcal / day (est.)`;

    document.getElementById('weekTotalSessions').textContent =
      String(totals.workoutCount);
    document.getElementById('weekActiveDays').textContent =
      `${totals.activeDays} of 7 active days`;

    contentEl.classList.remove('hidden');

    window.FitnessCharts.renderStepsChart(
      document.getElementById('stepsChart'),
      days
    );
    window.FitnessCharts.renderDurationChart(
      document.getElementById('durationChart'),
      days
    );

    renderDailyTable(days);
  } catch (error) {
    loadingEl.textContent = 'Could not load weekly progress data.';
    window.StrideLog.showToast(error.message, 'error');
  }
}

function renderDailyTable(days) {
  const tbody = document.getElementById('weeklyTableBody');
  tbody.textContent = '';

  days.forEach((day) => {
    const tr = document.createElement('tr');

    const cells = [
      day.label,
      window.StrideLog.formatNumber(day.steps),
      `${day.durationMinutes} min`,
      `${window.StrideLog.formatNumber(day.caloriesBurned)} kcal`,
      String(day.workoutCount),
    ];

    cells.forEach((value) => {
      const td = document.createElement('td');
      td.textContent = value;
      tr.appendChild(td);
    });

    tbody.appendChild(tr);
  });
}
