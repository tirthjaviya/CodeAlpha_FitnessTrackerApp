let pendingAction = null;

document.addEventListener('DOMContentLoaded', () => {
  setupThemeControls();
  setupSettingsActions();
  setupConfirmModal();
  loadWorkoutCount();
});

function setupThemeControls() {
  const buttons = document.querySelectorAll('[data-theme-choice]');
  const active = window.StrideLog.getSavedTheme();

  function updateButtons(selected) {
    buttons.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.themeChoice === selected);
    });
  }

  updateButtons(active);

  buttons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const choice = btn.dataset.themeChoice;
      window.StrideLog.setTheme(choice);
      updateButtons(choice);
      window.StrideLog.showToast(`Theme set to ${choice}.`, 'success');
    });
  });
}

async function loadWorkoutCount() {
  const el = document.getElementById('settingsWorkoutCount');
  try {
    const data = await window.FitnessAPI.getDailyStats(
      window.StrideLog.getTodayDateKey()
    );
    el.textContent = `${data.totalWorkoutsEver} workouts`;
  } catch {
    el.textContent = 'Unavailable';
  }
}

function setupSettingsActions() {
  document.getElementById('resetGoalsBtn').addEventListener('click', () => {
    openConfirmModal({
      title: 'Reset fitness goals?',
      message:
        'Your daily targets will be reset to 8,000 steps, 45 workout minutes, and 400 estimated calories.',
      confirmLabel: 'Reset Goals',
      action: async () => {
        await window.FitnessAPI.resetGoals();
        window.StrideLog.showToast('Goals reset to defaults.', 'success');
      },
    });
  });

  document.getElementById('clearHistoryBtn').addEventListener('click', () => {
    openConfirmModal({
      title: 'Clear all activity history?',
      message:
        'This will permanently delete every recorded workout and daily step entry from MongoDB. This cannot be undone.',
      confirmLabel: 'Clear History',
      action: async () => {
        await window.FitnessAPI.clearAllWorkouts();
        window.StrideLog.showToast('All activity history cleared.', 'success');
        await loadWorkoutCount();
      },
    });
  });
}

function setupConfirmModal() {
  const modal = document.getElementById('confirmModal');
  const cancelBtn = document.getElementById('modalCancelBtn');
  const confirmBtn = document.getElementById('modalConfirmBtn');

  cancelBtn.addEventListener('click', closeConfirmModal);
  modal.addEventListener('click', (event) => {
    if (event.target === modal) closeConfirmModal();
  });

  confirmBtn.addEventListener('click', async () => {
    if (!pendingAction) return;

    confirmBtn.disabled = true;
    const label = confirmBtn.textContent;
    confirmBtn.textContent = 'Working...';

    try {
      await pendingAction();
      closeConfirmModal();
    } catch (error) {
      window.StrideLog.showToast(error.message, 'error');
    } finally {
      confirmBtn.disabled = false;
      confirmBtn.textContent = label;
    }
  });
}

function openConfirmModal({ title, message, confirmLabel, action }) {
  pendingAction = action;
  document.getElementById('confirmModalTitle').textContent = title;
  document.getElementById('confirmModalMessage').textContent = message;
  document.getElementById('modalConfirmBtn').textContent = confirmLabel;
  document.getElementById('confirmModal').hidden = false;
}

function closeConfirmModal() {
  pendingAction = null;
  document.getElementById('confirmModal').hidden = true;
}
