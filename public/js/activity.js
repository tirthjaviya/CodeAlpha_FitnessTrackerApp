let isSubmitting = false;
let editingWorkoutId = null;

document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('activityForm');
  if (!form) return;

  const dateInput = document.getElementById('activityDate');
  dateInput.value = window.StrideLog.getTodayDateKey();

  setupClearValidationOnInput();

  const params = new URLSearchParams(window.location.search);
  const idParam = params.get('id');
  if (idParam) {
    editingWorkoutId = idParam;
    loadWorkoutForEdit(idParam);
  }

  form.addEventListener('submit', handleActivitySubmit);
});

function setupClearValidationOnInput() {
  const fields = [
    ['exerciseType', 'exerciseTypeError'],
    ['activityDate', 'activityDateError'],
    ['durationMinutes', 'durationError'],
    ['caloriesBurned', 'caloriesError'],
    ['stepsInput', 'stepsError'],
  ];

  fields.forEach(([inputId, errorId]) => {
    const input = document.getElementById(inputId);
    const errorEl = document.getElementById(errorId);
    if (!input || !errorEl) return;

    input.addEventListener('input', () => {
      input.classList.remove('is-invalid');
      errorEl.textContent = '';
    });
  });
}

async function loadWorkoutForEdit(id) {
  const loadingEl = document.getElementById('editLoading');
  const notFoundEl = document.getElementById('editNotFound');
  const cardEl = document.getElementById('activityFormCard');

  document.getElementById('formPageTitle').textContent = 'Edit Activity';
  document.getElementById('formPageSubtitle').textContent =
    'Update your recorded workout details. Daily and weekly totals will recalculate automatically.';
  document.getElementById('saveActivityBtn').textContent = 'Save Changes';

  loadingEl.classList.remove('hidden');
  cardEl.classList.add('hidden');

  try {
    const { workout } = await window.FitnessAPI.getWorkoutById(id);
    document.getElementById('exerciseType').value = workout.exerciseType;
    document.getElementById('activityDate').value = workout.dateKey;
    document.getElementById('durationMinutes').value = String(workout.durationMinutes);
    document.getElementById('caloriesBurned').value = String(workout.caloriesBurned);
    document.getElementById('stepsInput').value =
      workout.steps > 0 ? String(workout.steps) : '';
    document.getElementById('notesInput').value = workout.notes || '';

    loadingEl.classList.add('hidden');
    cardEl.classList.remove('hidden');
  } catch (error) {
    loadingEl.classList.add('hidden');
    notFoundEl.classList.remove('hidden');
    window.StrideLog.showToast(error.message, 'error');
  }
}

function setFieldError(inputId, errorId, message) {
  const input = document.getElementById(inputId);
  const errorEl = document.getElementById(errorId);
  if (input) input.classList.add('is-invalid');
  if (errorEl) errorEl.textContent = message;
}

function validateActivityForm() {
  let valid = true;

  const dateKey = document.getElementById('activityDate').value.trim();
  const durationRaw = document.getElementById('durationMinutes').value.trim();
  const caloriesRaw = document.getElementById('caloriesBurned').value.trim();
  const stepsRaw = document.getElementById('stepsInput').value.trim();

  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) {
    setFieldError('activityDate', 'activityDateError', 'Please select a valid date.');
    valid = false;
  }

  const duration = Number(durationRaw);
  if (durationRaw === '' || !Number.isFinite(duration)) {
    setFieldError('durationMinutes', 'durationError', 'Please enter workout duration.');
    valid = false;
  } else if (duration < 0) {
    setFieldError('durationMinutes', 'durationError', 'Duration cannot be negative.');
    valid = false;
  } else if (duration > 1440) {
    setFieldError('durationMinutes', 'durationError', 'Duration cannot exceed 1440 minutes.');
    valid = false;
  }

  const calories = Number(caloriesRaw);
  if (caloriesRaw === '' || !Number.isFinite(calories)) {
    setFieldError('caloriesBurned', 'caloriesError', 'Please enter estimated calories.');
    valid = false;
  } else if (calories < 0) {
    setFieldError('caloriesBurned', 'caloriesError', 'Calories cannot be negative.');
    valid = false;
  }

  if (stepsRaw !== '') {
    const steps = Number(stepsRaw);
    if (!Number.isFinite(steps) || steps < 0) {
      setFieldError('stepsInput', 'stepsError', 'Steps cannot be negative.');
      valid = false;
    }
  }

  return valid;
}

async function handleActivitySubmit(event) {
  event.preventDefault();
  if (isSubmitting) return;
  if (!validateActivityForm()) return;

  const btn = document.getElementById('saveActivityBtn');
  const originalText = btn.textContent;

  const stepsRaw = document.getElementById('stepsInput').value.trim();
  const payload = {
    exerciseType: document.getElementById('exerciseType').value,
    dateKey: document.getElementById('activityDate').value.trim(),
    durationMinutes: Number(document.getElementById('durationMinutes').value.trim()),
    caloriesBurned: Number(document.getElementById('caloriesBurned').value.trim()),
    steps: stepsRaw === '' ? 0 : Math.round(Number(stepsRaw)),
    notes: document.getElementById('notesInput').value.trim(),
  };

  isSubmitting = true;
  btn.disabled = true;
  btn.textContent = editingWorkoutId ? 'Saving...' : 'Logging...';

  try {
    if (editingWorkoutId) {
      await window.FitnessAPI.updateWorkout(editingWorkoutId, payload);
      window.StrideLog.queueToast('Activity updated successfully.', 'success');
      window.location.href = '/pages/history.html';
    } else {
      await window.FitnessAPI.createWorkout(payload);
      window.StrideLog.queueToast('Activity logged successfully.', 'success');
      window.location.href = '/index.html';
    }
  } catch (error) {
    window.StrideLog.showToast(error.message, 'error');
    isSubmitting = false;
    btn.disabled = false;
    btn.textContent = originalText;
  }
}
