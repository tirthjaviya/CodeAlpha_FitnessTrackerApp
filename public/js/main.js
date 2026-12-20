(function () {
  const THEME_STORAGE_KEY = 'stridelog_theme';
  const FLASH_TOAST_KEY = 'stridelog_flash_toast';

  function getSavedTheme() {
    return localStorage.getItem(THEME_STORAGE_KEY) || 'light';
  }

  function applyTheme(preference) {
    let resolved = preference;
    if (preference === 'system') {
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      resolved = prefersDark ? 'dark' : 'light';
    }
    document.documentElement.setAttribute('data-theme', resolved);
  }

  function setTheme(preference) {
    localStorage.setItem(THEME_STORAGE_KEY, preference);
    applyTheme(preference);
  }

  applyTheme(getSavedTheme());

  window
    .matchMedia('(prefers-color-scheme: dark)')
    .addEventListener('change', () => {
      if (getSavedTheme() === 'system') {
        applyTheme('system');
      }
    });

  function getTodayDateKey() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function formatDateKey(dateKey) {
    if (!dateKey || !/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return '';
    const [year, month, day] = dateKey.split('-').map(Number);
    const dt = new Date(year, month - 1, day);
    return dt.toLocaleDateString(undefined, {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  }

  function formatFullToday() {
    return new Date().toLocaleDateString(undefined, {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  }

  function formatNumber(value) {
    const num = Number(value) || 0;
    return num.toLocaleString();
  }

  function showToast(message, type = 'default') {
    const container = document.getElementById('toastContainer');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = 'toast';
    if (type === 'success') toast.classList.add('toast-success');
    if (type === 'error') toast.classList.add('toast-error');
    toast.textContent = message;

    container.appendChild(toast);
    setTimeout(() => toast.remove(), 3200);
  }

  function queueToast(message, type = 'success') {
    sessionStorage.setItem(FLASH_TOAST_KEY, JSON.stringify({ message, type }));
  }

  function flushQueuedToast() {
    const raw = sessionStorage.getItem(FLASH_TOAST_KEY);
    if (!raw) return;
    sessionStorage.removeItem(FLASH_TOAST_KEY);
    try {
      const { message, type } = JSON.parse(raw);
      if (message) showToast(message, type);
    } catch {
      // Ignore malformed sessionStorage data
    }
  }

  function setupMobileNav() {
    const toggle = document.getElementById('navToggle');
    const links = document.getElementById('navLinks');
    if (!toggle || !links) return;

    toggle.addEventListener('click', () => {
      const isOpen = links.classList.toggle('open');
      toggle.setAttribute('aria-expanded', String(isOpen));
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    setupMobileNav();
    flushQueuedToast();
  });

  window.StrideLog = {
    getSavedTheme,
    setTheme,
    getTodayDateKey,
    formatDateKey,
    formatFullToday,
    formatNumber,
    showToast,
    queueToast,
  };
})();
