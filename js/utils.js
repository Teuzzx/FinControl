const Utils = {
  formatCurrency(value) {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value || 0);
  },

  formatDate(date, format = 'short') {
    if (!date) return '';
    const d = new Date(date);
    if (format === 'short') {
      return d.toLocaleDateString('pt-BR');
    }
    if (format === 'long') {
      return d.toLocaleDateString('pt-BR', {
        day: 'numeric', month: 'long', year: 'numeric'
      });
    }
    if (format === 'full') {
      return d.toLocaleDateString('pt-BR', {
        day: 'numeric', month: 'long', year: 'numeric',
        hour: '2-digit', minute: '2-digit'
      });
    }
    return d.toLocaleDateString('pt-BR');
  },

  formatTime(date) {
    if (!date) return '';
    return new Date(date).toLocaleTimeString('pt-BR', {
      hour: '2-digit', minute: '2-digit'
    });
  },

  formatDateTime(date) {
    if (!date) return '';
    const d = new Date(date);
    return `${d.toLocaleDateString('pt-BR')} ${d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`;
  },

  formatMonthYear(date) {
    if (!date) return '';
    const d = new Date(date);
    return d.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
  },

  getMonthName(monthIndex) {
    const months = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
      'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
    return months[monthIndex];
  },

  getShortMonthName(monthIndex) {
    const months = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun',
      'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
    return months[monthIndex];
  },

  getDayName(dayIndex) {
    const days = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
    return days[dayIndex];
  },

  getShortDayName(dayIndex) {
    const days = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
    return days[dayIndex];
  },

  today() {
    return new Date().toISOString().split('T')[0];
  },

  nowISO() {
    return new Date().toISOString();
  },

  currentMonth() {
    const now = new Date();
    return { month: now.getMonth(), year: now.getFullYear() };
  },

  daysInMonth(month, year) {
    return new Date(year, month + 1, 0).getDate();
  },

  firstDayOfMonth(month, year) {
    return new Date(year, month, 1);
  },

  lastDayOfMonth(month, year) {
    return new Date(year, month + 1, 0);
  },

  parseCurrency(value) {
    if (typeof value === 'number') return value;
    const cleaned = String(value).replace(/[R$\s.]/g, '').replace(',', '.');
    return parseFloat(cleaned) || 0;
  },

  generateId() {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) {
      return crypto.randomUUID();
    }
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
      const r = Math.random() * 16 | 0;
      return (c === 'x' ? r : (r & 0x3 | 0x8)).toString(16);
    });
  },

  sanitizeHTML(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  },

  debounce(fn, delay = 300) {
    let timer;
    return function (...args) {
      clearTimeout(timer);
      timer = setTimeout(() => fn.apply(this, args), delay);
    };
  },

  throttle(fn, limit = 300) {
    let inThrottle;
    return function (...args) {
      if (!inThrottle) {
        fn.apply(this, args);
        inThrottle = true;
        setTimeout(() => { inThrottle = false; }, limit);
      }
    };
  },

  truncate(str, max = 50) {
    if (!str || str.length <= max) return str;
    return str.substring(0, max) + '...';
  },

  slugify(str) {
    return str.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^\w\s]/g, '').replace(/\s+/g, '-');
  },

  pluralize(count, singular, plural) {
    return count === 1 ? singular : (plural || singular + 's');
  },

  percentage(value, total) {
    if (!total || total === 0) return 0;
    return Math.round((value / total) * 100);
  },

  clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
  },

  randomBetween(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  },

  groupBy(array, key) {
    return array.reduce((result, item) => {
      const groupKey = typeof key === 'function' ? key(item) : item[key];
      if (!result[groupKey]) result[groupKey] = [];
      result[groupKey].push(item);
      return result;
    }, {});
  },

  sortBy(array, key, order = 'asc') {
    return [...array].sort((a, b) => {
      const aVal = typeof key === 'function' ? key(a) : a[key];
      const bVal = typeof key === 'function' ? key(b) : b[key];
      if (aVal < bVal) return order === 'asc' ? -1 : 1;
      if (aVal > bVal) return order === 'asc' ? 1 : -1;
      return 0;
    });
  },

  filterByDateRange(items, dateField, startDate, endDate) {
    return items.filter(item => {
      const date = new Date(item[dateField]);
      return date >= new Date(startDate) && date <= new Date(endDate);
    });
  },

  totalByField(array, field) {
    return array.reduce((sum, item) => sum + (parseFloat(item[field]) || 0), 0);
  },

  downloadFile(content, filename, type = 'text/plain') {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  },

  copyToClipboard(text) {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text);
    }
  },

  isMobile() {
    return window.innerWidth < 768;
  },

  isTablet() {
    return window.innerWidth >= 768 && window.innerWidth < 1024;
  },

  isDesktop() {
    return window.innerWidth >= 1024;
  },

  getBrowser() {
    const ua = navigator.userAgent;
    if (ua.includes('Chrome')) return 'Chrome';
    if (ua.includes('Firefox')) return 'Firefox';
    if (ua.includes('Safari')) return 'Safari';
    if (ua.includes('Edge')) return 'Edge';
    return 'Unknown';
  },

  getDeviceInfo() {
    return {
      userAgent: navigator.userAgent,
      platform: navigator.platform,
      language: navigator.language,
      browser: this.getBrowser(),
      screenWidth: window.screen.width,
      screenHeight: window.screen.height,
      theme: document.documentElement.getAttribute('data-theme') || 'light'
    };
  },

  escapeRegex(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  },

  highlightText(text, query) {
    if (!query) return text;
    const escaped = this.escapeRegex(query);
    const regex = new RegExp(`(${escaped})`, 'gi');
    return text.replace(regex, '<mark>$1</mark>');
  },

  calculateProgress(current, total) {
    if (!total || total <= 0) return 0;
    return Math.min(100, Math.round((current / total) * 100));
  },

  isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  },

  isValidCurrency(value) {
    return !isNaN(parseFloat(value)) && isFinite(value);
  },

  showSkeleton(container, count = 3, type = 'card') {
    container.innerHTML = '';
    for (let i = 0; i < count; i++) {
      const skeleton = document.createElement('div');
      skeleton.className = `skeleton skeleton-${type} stagger-${i + 1}`;
      skeleton.style.animationDelay = `${i * 0.05}s`;
      container.appendChild(skeleton);
    }
  }
};

window.Utils = Utils;
