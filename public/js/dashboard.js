let isSavingSteps = false;

document.addEventListener('DOMContentLoaded', () => {
  setHeaderGreeting();
  setupQuickStepsForm();
  loadDashboard();
});

function setHeaderGreeting() {
  const dateEl = document.getElementById('todayDateLabel');
  const headingEl = document.getElementById('welcomeHeading');

  if (dateEl) {
    dateEl.textContent = window.StrideLog.formatFullToday();
  }

  if (headingEl) {
    const hour = new Date().getHours();
    if (hour < 12) headingEl.textContent = 'Good morning';
    else if (hour < 17) headingEl.textContent = 'Good afternoon';
    else headingEl.textContent = 'Good evening';
  }
}

function setupQuickStepsForm() {
  const form = document.getElementById('quickStepsForm');
  const input = document.getElementById('quickStepsInput');
  const btn = document.getElementById('quickStepsBtn');
  if (!form || !input || !btn) return;

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (isSavingSteps) return;

    const raw = input.value.trim();
    const steps = Number(raw);
    if (raw === '' || !Number.isFinite(steps) || steps < 0) {
      window.StrideLog.showToast('Please enter a non-negative step count.', 'error');
      return;
    }

    isSavingSteps = true;
    btn.disabled = true;
    btn.textContent = 'Saving...';

    try {
      await window.FitnessAPI.saveSteps(
        window.StrideLog.getTodayDateKey(),
        Math.round(steps)
      );
      window.StrideLog.showToast("Today's steps updated.", 'success');
      await loadDashboard();
    } catch (error) {
      window.StrideLog.showToast(error.message, 'error');
    } finally {
      isSavingSteps = false;
      btn.disabled = false;
      btn.textContent = 'Save Steps';
    }
  });
}

async function loadDashboard() {
  const loadingEl = document.getElementById('recentLoading');
  const listEl = document.getElementById('recentList');
  const emptyEl = document.getElementById('dashboardEmpty');

  try {
    const todayKey = window.StrideLog.getTodayDateKey();
    const data = await window.FitnessAPI.getDailyStats(todayKey);
    const { today, goals, progress, weeklyOverview, recentWorkouts } = data;

    document.getElementById('statSteps').textContent =
      window.StrideLog.formatNumber(today.steps);
    document.getElementById('statCalories').textContent =
      `${window.StrideLog.formatNumber(today.caloriesBurned)} kcal`;
    document.getElementById('statMinutes').textContent =
      `${window.StrideLog.formatNumber(today.workoutMinutes)} min`;
    document.getElementById('statWorkouts').textContent =
      String(today.workoutCount);

    document.getElementById('quickStepsInput').value =
      today.steps > 0 ? String(today.steps) : '';

    updateGoalBar(
      'stepsGoalText',
      'stepsGoalBar',
      `${window.StrideLog.formatNumber(today.steps)} / ${window.StrideLog.formatNumber(goals.stepsGoal)} steps (${progress.stepsPercent}%)`,
      progress.stepsPercent
    );

    updateGoalBar(
      'minutesGoalText',
      'minutesGoalBar',
      `${window.StrideLog.formatNumber(today.workoutMinutes)} / ${window.StrideLog.formatNumber(goals.workoutMinutesGoal)} min (${progress.workoutMinutesPercent}%)`,
      progress.workoutMinutesPercent
    );

    updateGoalBar(
      'caloriesGoalText',
      'caloriesGoalBar',
      `${window.StrideLog.formatNumber(today.caloriesBurned)} / ${window.StrideLog.formatNumber(goals.calorieGoal)} kcal (${progress.caloriePercent}%)`,
      progress.caloriePercent
    );

    renderWeeklyOverview(weeklyOverview);

    loadingEl.classList.add('hidden');
    if (!recentWorkouts || recentWorkouts.length === 0) {
      listEl.classList.add('hidden');
      emptyEl.classList.remove('hidden');
      return;
    }

    emptyEl.classList.add('hidden');
    listEl.classList.remove('hidden');
    renderRecentWorkouts(listEl, recentWorkouts);
  } catch (error) {
    loadingEl.textContent =
      'Could not load dashboard data. Make sure the server and MongoDB are running.';
    window.StrideLog.showToast(error.message, 'error');
  }
}

function updateGoalBar(textId, barId, label, percent) {
  const textEl = document.getElementById(textId);
  const barEl = document.getElementById(barId);
  if (textEl) textEl.textContent = label;
  if (barEl) {
    const capped = Math.min(100, Math.max(0, percent));
    barEl.style.width = `${capped}%`;
    barEl.classList.toggle('progress-fill-complete', percent >= 100);
  }
}

function renderWeeklyOverview(weeklyOverview) {
  document.getElementById('weekMiniSteps').textContent =
    window.StrideLog.formatNumber(weeklyOverview.totals.steps);
  document.getElementById('weekMiniMinutes').textContent =
    `${window.StrideLog.formatNumber(weeklyOverview.totals.durationMinutes)} min`;
  document.getElementById('weekMiniSessions').textContent =
    String(weeklyOverview.totals.workoutCount);

  const barsContainer = document.getElementById('weeklyDayBars');
  barsContainer.textContent = '';

  const days = weeklyOverview.days || [];
  const maxMinutes = Math.max(
    1,
    ...days.map((d) => d.durationMinutes || 0)
  );

  days.forEach((day) => {
    const col = document.createElement('div');
    col.className = 'day-bar-col';
    col.title = `${day.label}: ${day.durationMinutes} min, ${window.StrideLog.formatNumber(day.steps)} steps`;

    const track = document.createElement('div');
    track.className = 'day-bar-track';

    const fill = document.createElement('div');
    fill.className = 'day-bar-fill';
    const heightPct =
      day.durationMinutes > 0
        ? Math.max(10, Math.round((day.durationMinutes / maxMinutes) * 100))
        : 0;
    fill.style.height = `${heightPct}%`;

    track.appendChild(fill);

    const label = document.createElement('span');
    label.className = 'day-bar-label';
    label.textContent = day.label.split(' ')[0];

    col.append(track, label);
    barsContainer.appendChild(col);
  });
}

function renderRecentWorkouts(container, workouts) {
  container.textContent = '';

  workouts.forEach((workout) => {
    const row = document.createElement('article');
    row.className = 'activity-row';

    const main = document.createElement('div');
    main.className = 'activity-row-main';

    const head = document.createElement('div');
    head.className = 'activity-row-head';

    const typeBadge = document.createElement('span');
    typeBadge.className = 'badge badge-accent';
    typeBadge.textContent = workout.exerciseType;

    const dateSpan = document.createElement('span');
    dateSpan.className = 'activity-date';
    dateSpan.textContent = window.StrideLog.formatDateKey(workout.dateKey);

    head.append(typeBadge, dateSpan);

    const metrics = document.createElement('div');
    metrics.className = 'activity-metrics';

    const durSpan = document.createElement('span');
    durSpan.textContent = `${workout.durationMinutes} min`;

    const calSpan = document.createElement('span');
    calSpan.textContent = `~${window.StrideLog.formatNumber(workout.caloriesBurned)} kcal (est.)`;

    metrics.append(durSpan, calSpan);

    if (workout.steps > 0) {
      const stepsSpan = document.createElement('span');
      stepsSpan.textContent = `${window.StrideLog.formatNumber(workout.steps)} steps`;
      metrics.appendChild(stepsSpan);
    }

    main.append(head, metrics);

    if (workout.notes) {
      const notes = document.createElement('p');
      notes.className = 'activity-notes-preview';
      notes.textContent = workout.notes;
      main.appendChild(notes);
    }

    const actions = document.createElement('div');
    actions.className = 'activity-row-actions';

    const editLink = document.createElement('a');
    editLink.className = 'btn btn-secondary btn-sm';
    editLink.href = `/pages/add-activity.html?id=${encodeURIComponent(workout._id)}`;
    editLink.textContent = 'Edit';

    actions.appendChild(editLink);
    row.append(main, actions);
    container.appendChild(row);
  });
}
