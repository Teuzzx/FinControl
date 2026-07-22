const Charts = {
  instances: {},

  cssVar(name, alpha = null) {
    const val = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    if (!val) return '#000000';
    if (alpha !== null) {
      const r = parseInt(val.slice(1,3), 16);
      const g = parseInt(val.slice(3,5), 16);
      const b = parseInt(val.slice(5,7), 16);
      return `rgba(${r},${g},${b},${alpha})`;
    }
    return val;
  },

  getColors(count = 5) {
    const palette = [
      '#6C5CE7', '#00CEC9', '#FDCB6E', '#E17055', '#00B894',
      '#74B9FF', '#FF7675', '#A29BFE', '#55EFC4', '#D63031',
      '#0984E3', '#FAB1A0', '#81ECEC', '#FD79A8', '#636E72'
    ];
    return Array.from({ length: count }, (_, i) => palette[i % palette.length]);
  },

  createPieChart(canvasId, data, options = {}) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.parentElement.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    canvas.style.width = rect.width + 'px';
    canvas.style.height = rect.height + 'px';
    ctx.scale(dpr, dpr);

    const width = rect.width;
    const height = rect.height;
    const cx = width / 2;
    const cy = height / 2;
    const radius = Math.min(width, height) / 2 * 0.75;

    ctx.clearRect(0, 0, width, height);

    const total = data.reduce((s, d) => s + d.value, 0);
    if (total === 0) {
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.strokeStyle = this.cssVar('--border-color');
      ctx.lineWidth = 20;
      ctx.stroke();
      return;
    }

    let startAngle = -Math.PI / 2;
    const colors = this.getColors(data.length);

    data.forEach((item, i) => {
      const sliceAngle = (item.value / total) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, radius, startAngle, startAngle + sliceAngle);
      ctx.closePath();
      ctx.fillStyle = item.color || colors[i];
      ctx.fill();

      if (options.showLabels && sliceAngle > 0.3) {
        const labelAngle = startAngle + sliceAngle / 2;
        const lx = cx + Math.cos(labelAngle) * radius * 0.65;
        const ly = cy + Math.sin(labelAngle) * radius * 0.65;
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 12px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(Math.round((item.value / total) * 100) + '%', lx, ly);
      }

      startAngle += sliceAngle;
    });

    ctx.beginPath();
    ctx.arc(cx, cy, radius * 0.5, 0, Math.PI * 2);
    ctx.fillStyle = this.cssVar('--bg-card');
    ctx.fill();
  },

  createBarChart(canvasId, data, options = {}) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.parentElement.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    canvas.style.width = rect.width + 'px';
    canvas.style.height = rect.height + 'px';
    ctx.scale(dpr, dpr);

    const width = rect.width;
    const height = rect.height;
    const padding = { top: 20, bottom: 30, left: 10, right: 10 };
    const chartW = width - padding.left - padding.right;
    const chartH = height - padding.top - padding.bottom;

    ctx.clearRect(0, 0, width, height);

    const maxVal = Math.max(...data.map(d => d.value), 1);
    const barCount = data.length;
    const barGap = chartW * 0.2 / barCount;
    const barWidth = (chartW - barGap * (barCount + 1)) / barCount;
    const colors = this.getColors(data.length);

    data.forEach((item, i) => {
      const barH = (item.value / maxVal) * chartH;
      const x = padding.left + barGap + i * (barWidth + barGap);
      const y = padding.top + chartH - barH;

      const gradient = ctx.createLinearGradient(x, y, x, padding.top + chartH);
      const color = item.color || colors[i];
      gradient.addColorStop(0, color);
      gradient.addColorStop(1, color + '40');
      ctx.fillStyle = gradient;

      const radius = 4;
      ctx.beginPath();
      ctx.moveTo(x + radius, y);
      ctx.lineTo(x + barWidth - radius, y);
      ctx.quadraticCurveTo(x + barWidth, y, x + barWidth, y + radius);
      ctx.lineTo(x + barWidth, padding.top + chartH);
      ctx.lineTo(x, padding.top + chartH);
      ctx.lineTo(x, y + radius);
      ctx.quadraticCurveTo(x, y, x + radius, y);
      ctx.fill();

      if (options.showValues) {
        ctx.fillStyle = this.cssVar('--text-secondary');
        ctx.font = '10px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('R$' + item.value.toFixed(2).replace('.', ','), x + barWidth / 2, y - 6);
      }

      if (options.showLabels) {
        ctx.fillStyle = this.cssVar('--text-secondary');
        ctx.font = '9px Inter, sans-serif';
        ctx.textAlign = 'center';
        const label = item.label.length > 12 ? item.label.substring(0, 10) + '..' : item.label;
        ctx.fillText(label, x + barWidth / 2, padding.top + chartH + 16);
      }
    });
  },

  createLineChart(canvasId, data, options = {}) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.parentElement.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    canvas.style.width = rect.width + 'px';
    canvas.style.height = rect.height + 'px';
    ctx.scale(dpr, dpr);

    const width = rect.width;
    const height = rect.height;
    const padding = { top: 20, bottom: 30, left: 10, right: 10 };
    const chartW = width - padding.left - padding.right;
    const chartH = height - padding.top - padding.bottom;

    ctx.clearRect(0, 0, width, height);

    const maxVal = Math.max(...data.map(d => d.value), 1);
    const pointCount = data.length;
    const stepX = pointCount > 1 ? chartW / (pointCount - 1) : chartW / 2;
    const primaryColor = this.cssVar('--primary');

    if (pointCount < 2) {
      ctx.fillStyle = this.cssVar('--text-secondary');
      ctx.font = '14px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Dados insuficientes', width / 2, height / 2);
      return;
    }

    const points = data.map((item, i) => ({
      x: padding.left + i * stepX,
      y: padding.top + chartH - (item.value / maxVal) * chartH,
      value: item.value,
      label: item.label
    }));

    const gradient = ctx.createLinearGradient(0, padding.top, 0, padding.top + chartH);
    gradient.addColorStop(0, this.cssVar('--primary', 0.15));
    gradient.addColorStop(1, this.cssVar('--primary', 0));
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.moveTo(points[0].x, padding.top + chartH);
    points.forEach(p => ctx.lineTo(p.x, p.y));
    ctx.lineTo(points[points.length - 1].x, padding.top + chartH);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = primaryColor;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    points.forEach((p, i) => {
      if (i === 0) ctx.moveTo(p.x, p.y);
      else {
        const cp1x = (points[i - 1].x + p.x) / 2;
        ctx.bezierCurveTo(cp1x, points[i - 1].y, cp1x, p.y, p.x, p.y);
      }
    });
    ctx.stroke();

    points.forEach(p => {
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
      ctx.fillStyle = this.cssVar('--bg-card');
      ctx.fill();
      ctx.strokeStyle = primaryColor;
      ctx.lineWidth = 2;
      ctx.stroke();
    });

    if (options.showLabels) {
      const labelStep = Math.max(1, Math.floor(pointCount / 6));
      points.forEach((p, i) => {
        if (i % labelStep === 0 || i === pointCount - 1) {
          ctx.fillStyle = this.cssVar('--text-secondary');
          ctx.font = '9px Inter, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(p.label, p.x, padding.top + chartH + 18);
        }
      });
    }
  },

  createAreaChart(canvasId, datasets, options = {}) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.parentElement.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    canvas.style.width = rect.width + 'px';
    canvas.style.height = rect.height + 'px';
    ctx.scale(dpr, dpr);

    const width = rect.width;
    const height = rect.height;
    const padding = { top: 20, bottom: 30, left: 10, right: 10 };
    const chartW = width - padding.left - padding.right;
    const chartH = height - padding.top - padding.bottom;

    ctx.clearRect(0, 0, width, height);

    const allValues = datasets.flatMap(d => d.data.map(p => p.value));
    const maxVal = Math.max(...allValues, 1);
    const pointCount = datasets[0]?.data.length || 0;
    const stepX = pointCount > 1 ? chartW / (pointCount - 1) : chartW / 2;
    const colors = this.getColors(datasets.length);

    if (pointCount < 2) {
      ctx.fillStyle = this.cssVar('--text-secondary');
      ctx.font = '14px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Dados insuficientes', width / 2, height / 2);
      return;
    }

    datasets.forEach((dataset, di) => {
      const color = dataset.color || colors[di];
      const points = dataset.data.map((item, i) => ({
        x: padding.left + i * stepX,
        y: padding.top + chartH - (item.value / maxVal) * chartH,
        value: item.value,
        label: item.label
      }));

      const gradient = ctx.createLinearGradient(0, padding.top, 0, padding.top + chartH);
      gradient.addColorStop(0, color + '60');
      gradient.addColorStop(1, color + '05');
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.moveTo(points[0].x, padding.top + chartH);
      points.forEach(p => ctx.lineTo(p.x, p.y));
      ctx.lineTo(points[points.length - 1].x, padding.top + chartH);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      points.forEach((p, i) => {
        if (i === 0) ctx.moveTo(p.x, p.y);
        else {
          const cp1x = (points[i - 1].x + p.x) / 2;
          ctx.bezierCurveTo(cp1x, points[i - 1].y, cp1x, p.y, p.x, p.y);
        }
      });
      ctx.stroke();
    });
  },

  createComparisonChart(canvasId, incomeData, expenseData, options = {}) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.parentElement.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    canvas.style.width = rect.width + 'px';
    canvas.style.height = rect.height + 'px';
    ctx.scale(dpr, dpr);

    const width = rect.width;
    const height = rect.height;
    const padding = { top: 30, bottom: 30, left: 10, right: 10 };
    const chartW = width - padding.left - padding.right;
    const chartH = height - padding.top - padding.bottom;

    ctx.clearRect(0, 0, width, height);

    const allVals = [...incomeData.map(d => d.value), ...expenseData.map(d => d.value)];
    const maxVal = Math.max(...allVals, 1);
    const barCount = Math.max(incomeData.length, expenseData.length);
    const groupWidth = chartW / barCount;
    const barWidth = groupWidth * 0.3;
    const gap = groupWidth * 0.1;

    incomeData.forEach((item, i) => {
      const barH = (item.value / maxVal) * chartH;
      const x = padding.left + i * groupWidth + gap;
      const y = padding.top + chartH - barH;

      const gradient = ctx.createLinearGradient(x, y, x, padding.top + chartH);
      gradient.addColorStop(0, '#00B894');
      gradient.addColorStop(1, '#00B89440');
      ctx.fillStyle = gradient;
      const radius = 3;
      ctx.beginPath();
      ctx.moveTo(x + radius, y);
      ctx.lineTo(x + barWidth - radius, y);
      ctx.quadraticCurveTo(x + barWidth, y, x + barWidth, y + radius);
      ctx.lineTo(x + barWidth, padding.top + chartH);
      ctx.lineTo(x, padding.top + chartH);
      ctx.lineTo(x, y + radius);
      ctx.quadraticCurveTo(x, y, x + radius, y);
      ctx.fill();
    });

    expenseData.forEach((item, i) => {
      const barH = (item.value / maxVal) * chartH;
      const x = padding.left + i * groupWidth + gap * 2 + barWidth;
      const y = padding.top + chartH - barH;

      const gradient = ctx.createLinearGradient(x, y, x, padding.top + chartH);
      gradient.addColorStop(0, '#FF7675');
      gradient.addColorStop(1, '#FF767540');
      ctx.fillStyle = gradient;
      const radius = 3;
      ctx.beginPath();
      ctx.moveTo(x + radius, y);
      ctx.lineTo(x + barWidth - radius, y);
      ctx.quadraticCurveTo(x + barWidth, y, x + barWidth, y + radius);
      ctx.lineTo(x + barWidth, padding.top + chartH);
      ctx.lineTo(x, padding.top + chartH);
      ctx.lineTo(x, y + radius);
      ctx.quadraticCurveTo(x, y, x + radius, y);
      ctx.fill();
    });

    if (options.showLabels) {
      const labelStep = Math.max(1, Math.floor(barCount / 6));
      incomeData.forEach((item, i) => {
        if (i % labelStep === 0 || i === barCount - 1) {
          ctx.fillStyle = this.cssVar('--text-secondary');
          ctx.font = '9px Inter, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(item.label, padding.left + i * groupWidth + groupWidth / 2, padding.top + chartH + 18);
        }
      });
    }

    ctx.fillStyle = '#00B894';
    ctx.fillRect(padding.left, padding.top - 16, 10, 10);
    ctx.fillStyle = this.cssVar('--text-secondary');
    ctx.font = '11px Inter, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Receitas', padding.left + 14, padding.top - 6);

    ctx.fillStyle = '#FF7675';
    ctx.fillRect(padding.left + 80, padding.top - 16, 10, 10);
    ctx.fillStyle = this.cssVar('--text-secondary');
    ctx.fillText('Despesas', padding.left + 94, padding.top - 6);
  },

  resizeAll() {
    document.querySelectorAll('canvas.chart-canvas').forEach(canvas => {
      const id = canvas.id;
      if (this.instances[id]) {
        this.instances[id]();
      }
    });
  }
};

window.Charts = Charts;
