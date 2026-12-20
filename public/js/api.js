(function () {
  async function request(url, options = {}) {
    const config = {
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
      ...options,
    };

    const response = await fetch(url, config);
    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(data.message || 'Request failed. Please try again.');
    }

    return data;
  }

  function getDailyStats(dateKey) {
    const query = dateKey ? `?date=${encodeURIComponent(dateKey)}` : '';
    return request(`/api/stats/daily${query}`);
  }

  function getWeeklyStats(endDateKey) {
    const query = endDateKey ? `?endDate=${encodeURIComponent(endDateKey)}` : '';
    return request(`/api/stats/weekly${query}`);
  }

  function getWorkouts({
    search = '',
    type = 'All',
    period = 'all',
    date = '',
    page = 1,
    limit = 10,
  } = {}) {
    const params = new URLSearchParams();
    if (search.trim()) params.set('search', search.trim());
    if (type && type !== 'All') params.set('type', type);
    if (date) {
      params.set('date', date);
    } else if (period && period !== 'all') {
      params.set('period', period);
    }
    params.set('page', String(page));
    params.set('limit', String(limit));

    return request(`/api/workouts?${params.toString()}`);
  }

  function getWorkoutById(id) {
    return request(`/api/workouts/${encodeURIComponent(id)}`);
  }

  function createWorkout(payload) {
    return request('/api/workouts', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  function updateWorkout(id, payload) {
    return request(`/api/workouts/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  }

  function deleteWorkout(id) {
    return request(`/api/workouts/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  }

  function clearAllWorkouts() {
    return request('/api/workouts', {
      method: 'DELETE',
    });
  }

  function saveSteps(dateKey, steps) {
    return request('/api/steps', {
      method: 'POST',
      body: JSON.stringify({ dateKey, steps }),
    });
  }

  function getGoals() {
    return request('/api/goals');
  }

  function updateGoals(payload) {
    return request('/api/goals', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  }

  function resetGoals() {
    return request('/api/goals/reset', {
      method: 'POST',
    });
  }

  window.FitnessAPI = {
    getDailyStats,
    getWeeklyStats,
    getWorkouts,
    getWorkoutById,
    createWorkout,
    updateWorkout,
    deleteWorkout,
    clearAllWorkouts,
    saveSteps,
    getGoals,
    updateGoals,
    resetGoals,
  };
})();
