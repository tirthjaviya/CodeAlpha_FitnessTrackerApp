const historyState = {
  search: '',
  type: 'All',
  period: 'all',
  date: '',
  page: 1,
  limit: 10,
  totalPages: 1,
  pendingDeleteId: null,
  debounceTimer: null,
};

document.addEventListener('DOMContentLoaded', () => {
  setupHistoryControls();
  setupModals();
  loadHistory();
});

function setupHistoryControls() {
  const searchInput = document.getElementById('searchInput');
  const typeFilter = document.getElementById('typeFilter');
  const periodFilter = document.getElementById('periodFilter');
  const dateFilter = document.getElementById('dateFilter');

  searchInput.addEventListener('input', () => {
    clearTimeout(historyState.debounceTimer);
    historyState.debounceTimer = setTimeout(() => {
      historyState.search = searchInput.value;
      historyState.page = 1;
      loadHistory();
    }, 220);
  });

  typeFilter.addEventListener('change', () => {
    historyState.type = typeFilter.value;
    historyState.page = 1;
    loadHistory();
  });

  periodFilter.addEventListener('change', () => {
    historyState.period = periodFilter.value;
    historyState.date = '';
    dateFilter.value = '';
    historyState.page = 1;
    loadHistory();
  });

  dateFilter.addEventListener('change', () => {
    historyState.date = dateFilter.value;
    if (historyState.date) {
      historyState.period = 'all';
      periodFilter.value = 'all';
    }
    historyState.page = 1;
    loadHistory();
  });

  document.getElementById('prevPageBtn').addEventListener('click', () => {
    if (historyState.page > 1) {
      historyState.page -= 1;
      loadHistory();
    }
  });

  document.getElementById('nextPageBtn').addEventListener('click', () => {
    if (historyState.page < historyState.totalPages) {
      historyState.page += 1;
      loadHistory();
    }
  });
}

async function loadHistory() {
  const loadingEl = document.getElementById('historyLoading');
  const listEl = document.getElementById('historyList');
  const emptyEl = document.getElementById('historyEmpty');
  const countEl = document.getElementById('historyCount');
  const paginationBar = document.getElementById('paginationBar');

  loadingEl.classList.remove('hidden');
  listEl.classList.add('hidden');
  emptyEl.classList.add('hidden');
  paginationBar.classList.add('hidden');

  try {
    const { workouts, pagination } = await window.FitnessAPI.getWorkouts({
      search: historyState.search,
      type: historyState.type,
      period: historyState.period,
      date: historyState.date,
      page: historyState.page,
      limit: historyState.limit,
    });

    loadingEl.classList.add('hidden');
    historyState.totalPages = pagination.totalPages;

    countEl.textContent =
      pagination.totalCount === 1
        ? 'Showing 1 recorded activity'
        : `Showing ${pagination.totalCount} recorded activities`;

    if (workouts.length === 0) {
      renderEmptyState();
      emptyEl.classList.remove('hidden');
      return;
    }

    renderActivityList(listEl, workouts);
    listEl.classList.remove('hidden');

    if (pagination.totalPages > 1) {
      document.getElementById('paginationInfo').textContent =
        `Page ${pagination.page} of ${pagination.totalPages}`;
      document.getElementById('prevPageBtn').disabled = pagination.page <= 1;
      document.getElementById('nextPageBtn').disabled =
        pagination.page >= pagination.totalPages;
      paginationBar.classList.remove('hidden');
    }
  } catch (error) {
    loadingEl.textContent = 'Could not load activity history.';
    window.StrideLog.showToast(error.message, 'error');
  }
}

function renderEmptyState() {
  const titleEl = document.getElementById('emptyTitle');
  const msgEl = document.getElementById('emptyMessage');
  const actionsEl = document.getElementById('emptyActions');

  const isFiltered =
    historyState.search.trim() !== '' ||
    historyState.type !== 'All' ||
    historyState.period !== 'all' ||
    historyState.date !== '';

  actionsEl.textContent = '';

  if (isFiltered) {
    titleEl.textContent = 'No matching activities';
    msgEl.textContent = 'Try clearing your search or changing the date or exercise filter.';

    const clearBtn = document.createElement('button');
    clearBtn.type = 'button';
    clearBtn.className = 'btn btn-secondary';
    clearBtn.textContent = 'Clear Filters';
    clearBtn.addEventListener('click', () => {
      historyState.search = '';
      historyState.type = 'All';
      historyState.period = 'all';
      historyState.date = '';
      historyState.page = 1;
      document.getElementById('searchInput').value = '';
      document.getElementById('typeFilter').value = 'All';
      document.getElementById('periodFilter').value = 'all';
      document.getElementById('dateFilter').value = '';
      loadHistory();
    });
    actionsEl.appendChild(clearBtn);
  } else {
    titleEl.textContent = 'No activities recorded yet';
    msgEl.textContent = 'Log your first workout to start building your fitness history.';

    const addLink = document.createElement('a');
    addLink.href = '/pages/add-activity.html';
    addLink.className = 'btn btn-primary';
    addLink.textContent = 'Add Activity';
    actionsEl.appendChild(addLink);
  }
}

function renderActivityList(container, workouts) {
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

    const viewBtn = document.createElement('button');
    viewBtn.type = 'button';
    viewBtn.className = 'btn btn-secondary btn-sm';
    viewBtn.textContent = 'Details';
    viewBtn.addEventListener('click', () => openDetailModal(workout));

    const editLink = document.createElement('a');
    editLink.className = 'btn btn-secondary btn-sm';
    editLink.href = `/pages/add-activity.html?id=${encodeURIComponent(workout._id)}`;
    editLink.textContent = 'Edit';

    const deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.className = 'btn btn-danger-soft btn-sm';
    deleteBtn.textContent = 'Delete';
    deleteBtn.addEventListener('click', () => openDeleteModal(workout));

    actions.append(viewBtn, editLink, deleteBtn);
    row.append(main, actions);
    container.appendChild(row);
  });
}

function setupModals() {
  const detailModal = document.getElementById('detailModal');
  document.getElementById('closeDetailBtn').addEventListener('click', () => {
    detailModal.hidden = true;
  });
  detailModal.addEventListener('click', (event) => {
    if (event.target === detailModal) detailModal.hidden = true;
  });

  const deleteModal = document.getElementById('deleteModal');
  const confirmBtn = document.getElementById('confirmDeleteBtn');
  document.getElementById('cancelDeleteBtn').addEventListener('click', () => {
    historyState.pendingDeleteId = null;
    deleteModal.hidden = true;
  });
  deleteModal.addEventListener('click', (event) => {
    if (event.target === deleteModal) {
      historyState.pendingDeleteId = null;
      deleteModal.hidden = true;
    }
  });

  confirmBtn.addEventListener('click', async () => {
    if (!historyState.pendingDeleteId) return;

    confirmBtn.disabled = true;
    confirmBtn.textContent = 'Deleting...';

    try {
      await window.FitnessAPI.deleteWorkout(historyState.pendingDeleteId);
      historyState.pendingDeleteId = null;
      deleteModal.hidden = true;
      window.StrideLog.showToast('Activity deleted.', 'success');
      await loadHistory();
    } catch (error) {
      window.StrideLog.showToast(error.message, 'error');
    } finally {
      confirmBtn.disabled = false;
      confirmBtn.textContent = 'Delete';
    }
  });
}

function openDetailModal(workout) {
  const body = document.getElementById('detailModalBody');
  body.textContent = '';

  const rows = [
    ['Exercise Type', workout.exerciseType],
    ['Date', window.StrideLog.formatDateKey(workout.dateKey)],
    ['Duration', `${workout.durationMinutes} minutes`],
    ['Estimated Calories', `${window.StrideLog.formatNumber(workout.caloriesBurned)} kcal (user estimate)`],
    ['Steps', workout.steps > 0 ? window.StrideLog.formatNumber(workout.steps) : 'Not applicable'],
    ['Notes', workout.notes || 'No notes added'],
  ];

  rows.forEach(([label, value]) => {
    const item = document.createElement('div');
    item.className = 'info-item';

    const keyEl = document.createElement('span');
    keyEl.className = 'info-key';
    keyEl.textContent = label;

    const valEl = document.createElement('span');
    valEl.className = 'info-value';
    valEl.textContent = value;

    item.append(keyEl, valEl);
    body.appendChild(item);
  });

  document.getElementById('detailModal').hidden = false;
}

function openDeleteModal(workout) {
  historyState.pendingDeleteId = workout._id;
  document.getElementById('deleteModalMessage').textContent =
    `Delete ${workout.exerciseType} (${workout.durationMinutes} min) on ${window.StrideLog.formatDateKey(workout.dateKey)}? This cannot be undone.`;
  document.getElementById('deleteModal').hidden = false;
}
