(function () {
  let stepsChartInstance = null;
  let durationChartInstance = null;

  function getChartColors() {
    const styles = getComputedStyle(document.documentElement);
    return {
      accent: styles.getPropertyValue('--accent').trim() || '#0f766e',
      accentSoft: styles.getPropertyValue('--accent-soft').trim() || '#e6f7f5',
      textMuted: styles.getPropertyValue('--text-muted').trim() || '#5b6876',
      border: styles.getPropertyValue('--border').trim() || '#e2e8ed',
    };
  }

  function renderStepsChart(canvas, days) {
    if (!canvas || typeof Chart === 'undefined') return;
    if (stepsChartInstance) {
      stepsChartInstance.destroy();
      stepsChartInstance = null;
    }

    const colors = getChartColors();
    const labels = days.map((d) => d.label);
    const values = days.map((d) => d.steps || 0);

    stepsChartInstance = new Chart(canvas, {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            label: 'Daily Steps',
            data: values,
            backgroundColor: colors.accent,
            borderRadius: 6,
            maxBarThickness: 38,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (ctx) => `${Number(ctx.parsed.y).toLocaleString()} steps`,
            },
          },
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { color: colors.textMuted },
          },
          y: {
            beginAtZero: true,
            grid: { color: colors.border },
            ticks: {
              color: colors.textMuted,
              precision: 0,
            },
            title: {
              display: true,
              text: 'Steps',
              color: colors.textMuted,
            },
          },
        },
      },
    });
  }

  function renderDurationChart(canvas, days) {
    if (!canvas || typeof Chart === 'undefined') return;
    if (durationChartInstance) {
      durationChartInstance.destroy();
      durationChartInstance = null;
    }

    const colors = getChartColors();
    const labels = days.map((d) => d.label);
    const values = days.map((d) => d.durationMinutes || 0);

    durationChartInstance = new Chart(canvas, {
      type: 'line',
      data: {
        labels,
        datasets: [
          {
            label: 'Workout Minutes',
            data: values,
            borderColor: colors.accent,
            backgroundColor: colors.accentSoft,
            borderWidth: 2.5,
            pointRadius: 4,
            pointHoverRadius: 6,
            pointBackgroundColor: colors.accent,
            fill: true,
            tension: 0.25,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (ctx) => `${ctx.parsed.y} minutes`,
            },
          },
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { color: colors.textMuted },
          },
          y: {
            beginAtZero: true,
            grid: { color: colors.border },
            ticks: {
              color: colors.textMuted,
              precision: 0,
            },
            title: {
              display: true,
              text: 'Minutes',
              color: colors.textMuted,
            },
          },
        },
      },
    });
  }

  window.FitnessCharts = {
    renderStepsChart,
    renderDurationChart,
  };
})();
