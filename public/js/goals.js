let isSavingGoals = false;

document.addEventListener('DOMContentLoaded', () => {
  setupGoalValidationClear();
  loadGoalsAndProgress();

  const form = document.getElementById('goalsForm');
  form.addEventListener('submit', handleGoalsSubmit);
});

function setupGoalValidationClear() {
  const pairs = [
    ['stepsGoalInput', 'stepsGoalError'],
    ['minutesGoalInput', 'minutesGoalError'],
    ['calorieGoalInput', 'calorieGoalError'],
  ];

  pairs.forEach(([inputId, errorId]) => {
    const input = document.getElementById(inputId);
    const errorEl = document.getElementById(errorId);
    if (!input || !errorEl) return;

    input.addEventListener('input', () => {
      input.classList.remove('is-invalid');
      errorEl.textContent = '';
    });
  });
}

async function loadGoalsAndProgress() {
  try {
    const todayKey = window.StrideLog.getTodayDateKey();
    const data = await window.FitnessAPI.getDailyStats(todayKey);
    const { today, goals, progress } = data;

    document.getElementById('stepsGoalInput').value = String(goals.stepsGoal);
    document.getElementById('minutesGoalInput').value = String(goals.workoutMinutesGoal);
    document.getElementById('calorieGoalInput').value = String(goals.calorieGoal);

    renderGoalCard({
      actual: today.steps,
      goal: goals.stepsGoal,
      percent: progress.stepsPercent,
      unit: 'steps',
      actualId: 'stepsActualVal',
      targetId: 'stepsTargetVal',
      badgeId: 'stepsPercentBadge',
      barId: 'goalStepsBar',
      statusId: 'stepsStatusText',
    });

    renderGoalCard({
      actual: today.workoutMinutes,
      goal: goals.workoutMinutesGoal,
      percent: progress.workoutMinutesPercent,
      unit: 'min',
      actualId: 'minutesActualVal',
      targetId: 'minutesTargetVal',
      badgeId: 'minutesPercentBadge',
      barId: 'goalMinutesBar',
      statusId: 'minutesStatusText',
    });

    renderGoalCard({
      actual: today.caloriesBurned,
      goal: goals.calorieGoal,
      percent: progress.caloriePercent,
      unit: 'kcal',
      actualId: 'caloriesActualVal',
      targetId: 'caloriesTargetVal',
      badgeId: 'caloriesPercentBadge',
      barId: 'goalCaloriesBar',
      statusId: 'caloriesStatusText',
    });
  } catch (error) {
    window.StrideLog.showToast(error.message, 'error');
  }
}

function renderGoalCard({
  actual,
  goal,
  percent,
  unit,
  actualId,
  targetId,
  badgeId,
  barId,
  statusId,
}) {
  document.getElementById(actualId).textContent = window.StrideLog.formatNumber(actual);
  document.getElementById(targetId).textContent =
    `/ ${window.StrideLog.formatNumber(goal)} ${unit}`;

  const badge = document.getElementById(badgeId);
  badge.textContent = `${percent}%`;
  badge.className = percent >= 100 ? 'badge badge-success' : 'badge badge-accent';

  const bar = document.getElementById(barId);
  bar.style.width = `${Math.min(100, Math.max(0, percent))}%`;
  bar.classList.toggle('progress-fill-complete', percent >= 100);

  const remaining = Math.max(0, goal - actual);
  const statusEl = document.getElementById(statusId);
  if (percent >= 100) {
    statusEl.textContent = 'Daily goal reached!';
  } else {
    statusEl.textContent = `${window.StrideLog.formatNumber(remaining)} ${unit} remaining today`;
  }
}

function setGoalError(inputId, errorId, message) {
  document.getElementById(inputId).classList.add('is-invalid');
  document.getElementById(errorId).textContent = message;
}

function validateGoalsForm() {
  const stepsGoal = Number(document.getElementById('stepsGoalInput').value);
  const workoutMinutesGoal = Number(document.getElementById('minutesGoalInput').value);
  const calorieGoal = Number(document.getElementById('calorieGoalInput').value);
  let valid = true;

  if (!Number.isFinite(stepsGoal) || stepsGoal <= 0) {
    setGoalError('stepsGoalInput', 'stepsGoalError', 'Must be greater than 0.');
    valid = false;
  }

  if (!Number.isFinite(workoutMinutesGoal) || workoutMinutesGoal <= 0 || workoutMinutesGoal > 1440) {
    setGoalError('minutesGoalInput', 'minutesGoalError', 'Enter a value between 1 and 1440.');
    valid = false;
  }

  if (!Number.isFinite(calorieGoal) || calorieGoal <= 0) {
    setGoalError('calorieGoalInput', 'calorieGoalError', 'Must be greater than 0.');
    valid = false;
  }

  return valid;
}

async function handleGoalsSubmit(event) {
  event.preventDefault();
  if (isSavingGoals) return;
  if (!validateGoalsForm()) return;

  const btn = document.getElementById('saveGoalsBtn');
  isSavingGoals = true;
  btn.disabled = true;
  btn.textContent = 'Saving...';

  try {
    await window.FitnessAPI.updateGoals({
      stepsGoal: Math.round(Number(document.getElementById('stepsGoalInput').value)),
      workoutMinutesGoal: Math.round(Number(document.getElementById('minutesGoalInput').value)),
      calorieGoal: Math.round(Number(document.getElementById('calorieGoalInput').value)),
    });
    window.StrideLog.showToast('Fitness goals saved.', 'success');
    await loadGoalsAndProgress();
  } catch (error) {
    window.StrideLog.showToast(error.message, 'error');
  } finally {
    isSavingGoals = false;
    btn.disabled = false;
    btn.textContent = 'Save Goals';
  }
}
