const Dashboard = {
  currentMonth: new Date().getMonth(),
  currentYear: new Date().getFullYear(),

  async render() {
    const container = document.getElementById('dashboard-content');
    Utils.showSkeleton(container, 6, 'card');

    setTimeout(() => {
      this.renderContent(container);
    }, 300);
  },

  renderContent(container) {
    const { month, year } = this.currentMonth !== undefined ?
      { month: this.currentMonth, year: this.currentYear } : Utils.currentMonth();

    const transactions = Storage.getMonthTransactions(month, year);
    const fixedExpenses = Storage.getFixedExpenses();
    const goals = Storage.getGoals();
    const categories = Storage.getCategories();

    const incomes = transactions.filter(t => t.type === 'income');
    const expenses = transactions.filter(t => t.type === 'expense');
    const totalIncome = Utils.totalByField(incomes, 'value');
    const totalExpense = Utils.totalByField(expenses, 'value');
    const balance = totalIncome - totalExpense;
    const totalFixed = Utils.totalByField(fixedExpenses, 'value');
    const savings = Math.max(0, balance);

    const sortedIncomes = Utils.sortBy(incomes, 'value', 'desc');
    const sortedExpenses = Utils.sortBy(expenses, 'value', 'desc');
    const biggestIncome = sortedIncomes[0] || null;
    const biggestExpense = sortedExpenses[0] || null;
    const lastTransaction = Utils.sortBy(transactions, 'date', 'desc')[0] || null;

    const today = new Date();
    const nextFixedExpenses = fixedExpenses
      .filter(fe => {
        const dueDay = parseInt(fe.dueDay);
        const dueDate = new Date(year, month, dueDay);
        return dueDate >= today && fe.status !== 'paid';
      })
      .sort((a, b) => a.dueDay - b.dueDay);

    const nextFixedExpense = nextFixedExpenses[0] || null;

    const expenseByCategory = Utils.groupBy(expenses, 'categoryId');
    const topExpenseCategory = Object.entries(expenseByCategory)
      .sort(([, a], [, b]) => Utils.totalByField(b, 'value') - Utils.totalByField(a, 'value'))[0];

    const incomeByCategory = Utils.groupBy(incomes, 'categoryId');
    const topIncomeCategory = Object.entries(incomeByCategory)
      .sort(([, a], [, b]) => Utils.totalByField(b, 'value') - Utils.totalByField(a, 'value'))[0];

    container.innerHTML = `
      <div class="mb-lg">
        <div class="flex items-center justify-between mb-md">
          <div>
            <h1 class="text-xl font-bold">Dashboard</h1>
            <p class="text-secondary text-sm">${Utils.formatMonthYear(new Date(year, month))}</p>
          </div>
          <div class="flex gap-sm">
            <button class="btn btn-ghost btn-sm" onclick="Dashboard.prevMonth()" aria-label="Mês anterior">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="15 18 9 12 15 6"/></svg>
            </button>
            <button class="btn btn-secondary btn-sm" onclick="Dashboard.currentMonthNow()">Atual</button>
            <button class="btn btn-ghost btn-sm" onclick="Dashboard.nextMonth()" aria-label="Próximo mês">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"/></svg>
            </button>
          </div>
        </div>
      </div>

      <div class="dashboard-stats grid grid-2 grid-4 mb-lg">
        ${this.statCard('Saldo Atual', Utils.formatCurrency(balance), balance >= 0 ? 'positive' : 'negative', 'wallet', balance >= 0 ? '#00B894' : '#FF7675')}
        ${this.statCard('Receitas', Utils.formatCurrency(totalIncome), 'positive', 'trending-up', '#00B894')}
        ${this.statCard('Despesas', Utils.formatCurrency(totalExpense), 'negative', 'trending-down', '#FF7675')}
        ${this.statCard('Economia', Utils.formatCurrency(savings), 'positive', 'save', '#6C5CE7')}
      </div>

      <div class="grid grid-2 mb-lg">
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">Resumo do Mês</h3>
          </div>
          <div class="flex flex-col gap-sm">
            <div class="flex justify-between">
              <span class="text-secondary">Total economizado</span>
              <span class="font-semibold text-success">${Utils.formatCurrency(savings)}</span>
            </div>
            <div class="flex justify-between">
              <span class="text-secondary">Maior gasto</span>
              <span class="font-semibold">${biggestExpense ? Utils.formatCurrency(biggestExpense.value) : '---'}</span>
            </div>
            <div class="flex justify-between">
              <span class="text-secondary">Maior receita</span>
              <span class="font-semibold">${biggestIncome ? Utils.formatCurrency(biggestIncome.value) : '---'}</span>
            </div>
            <div class="flex justify-between">
              <span class="text-secondary">Movimentações</span>
              <span class="font-semibold">${transactions.length}</span>
            </div>
            <div class="flex justify-between">
              <span class="text-secondary">Contas fixas</span>
              <span class="font-semibold">${fixedExpenses.length}</span>
            </div>
            <div class="flex justify-between">
              <span class="text-secondary">Categorias</span>
              <span class="font-semibold">${categories.length}</span>
            </div>
            <div class="flex justify-between">
              <span class="text-secondary">Percentual gasto</span>
              <span class="font-semibold ${totalIncome > 0 && (totalExpense / totalIncome) > 0.8 ? 'text-danger' : ''}">
                ${totalIncome > 0 ? Utils.percentage(totalExpense, totalIncome) : 0}%
              </span>
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <h3 class="card-title">Distribuição de Despesas</h3>
          </div>
          <div class="chart-container" style="height:220px">
            <canvas id="dashboard-expense-pie" class="chart-canvas"></canvas>
          </div>
        </div>
      </div>

      <div class="grid grid-2 mb-lg">
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">Receitas vs Despesas</h3>
          </div>
          <div class="chart-container" style="height:220px">
            <canvas id="dashboard-comparison" class="chart-canvas"></canvas>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <h3 class="card-title">Evolução Mensal</h3>
          </div>
          <div class="chart-container" style="height:220px">
            <canvas id="dashboard-evolution" class="chart-canvas"></canvas>
          </div>
        </div>
      </div>

      <div class="grid grid-2 mb-lg">
        ${this.renderLastTransactions(transactions)}
        ${this.renderNextExpenses(nextFixedExpenses)}
      </div>

      ${goals.length > 0 ? `
      <div class="card mb-lg">
        <div class="card-header">
          <h3 class="card-title">Metas Financeiras</h3>
          <button class="btn btn-ghost btn-sm" onclick="App.navigate('goals')">Ver todas</button>
        </div>
        <div class="grid grid-2 goals-grid">
          ${goals.slice(0, 4).map(g => this.renderGoalCard(g)).join('')}
        </div>
      </div>
      ` : ''}

      <div class="card">
        <div class="card-header">
          <h3 class="card-title">Última Movimentação</h3>
        </div>
        ${lastTransaction ? `
        <div class="flex items-center gap-md">
          <div class="stat-icon" style="background: ${lastTransaction.type === 'income' ? 'rgba(0,184,148,0.1)' : 'rgba(255,118,117,0.1)'}">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="${lastTransaction.type === 'income' ? '#00B894' : '#FF7675'}" stroke-width="2">
              ${lastTransaction.type === 'income' ? '<line x1="12" y1="5" x2="12" y2="19"/><polyline points="19 12 12 19 5 12"/>' : '<line x1="12" y1="19" x2="12" y2="5"/><polyline points="5 12 12 5 19 12"/>'}
            </svg>
          </div>
          <div class="flex-1">
            <p class="font-semibold">${Utils.sanitizeHTML(lastTransaction.name)}</p>
            <p class="text-secondary text-xs">${Utils.formatDateTime(lastTransaction.date)}</p>
          </div>
          <span class="font-bold ${lastTransaction.type === 'income' ? 'text-success' : 'text-danger'}">
            ${lastTransaction.type === 'income' ? '+' : '-'} ${Utils.formatCurrency(lastTransaction.value)}
          </span>
        </div>
        ` : '<div class="empty-state"><p>Nenhuma movimentação registrada</p></div>'}
      </div>
    `;

    this.renderCharts(transactions, incomes, expenses, month, year);
  },

  statCard(label, value, trend, icon, color) {
    return `
      <div class="stat-card animate-fadeIn">
        <div class="stat-icon" style="background: ${color}15">
          ${this.getIcon(icon, color)}
        </div>
        <div class="stat-label">${label}</div>
        <div class="stat-value">${value}</div>
      </div>
    `;
  },

  getIcon(name, color = 'currentColor') {
    const icons = {
      wallet: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2"><path d="M21 12V7H5a2 2 0 0 1 0-4h14v4"/><path d="M3 5v14a2 2 0 0 0 2 2h16v-5"/><path d="M18 12a2 2 0 0 0 0 4h4v-4z"/></svg>`,
      'trending-up': `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></svg>`,
      'trending-down': `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2"><polyline points="23 18 13.5 8.5 8.5 13.5 1 6"/><polyline points="17 18 23 18 23 12"/></svg>`,
      save: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>`,
      briefcase: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2"><rect x="2" y="7" width="20" height="14" rx="2" ry="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg>`,
      'credit-card': `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2"><rect x="1" y="4" width="22" height="16" rx="2" ry="2"/><line x1="1" y1="10" x2="23" y2="10"/></svg>`,
    };
    return icons[name] || `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2"><circle cx="12" cy="12" r="10"/></svg>`;
  },

  renderLastTransactions(transactions) {
    const recent = Utils.sortBy(transactions, 'date', 'desc').slice(0, 5);
    return `
      <div class="card">
        <div class="card-header">
          <h3 class="card-title">Últimas Movimentações</h3>
        </div>
        ${recent.length > 0 ? recent.map(t => `
          <div class="flex items-center gap-sm py-sm" style="border-bottom: 1px solid var(--border-color)">
            <div style="width: 32px;height:32px;border-radius:50%;background:${t.type === 'income' ? 'rgba(0,184,148,0.1)' : 'rgba(255,118,117,0.1)'};display:flex;align-items:center;justify-content:center;flex-shrink:0">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="${t.type === 'income' ? '#00B894' : '#FF7675'}" stroke-width="2">
                ${t.type === 'income' ? '<polyline points="23 18 13.5 8.5 8.5 13.5 1 6"/><polyline points="17 18 23 18 23 12"/>' : '<polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/>'}
              </svg>
            </div>
            <div class="flex-1" style="min-width:0">
              <p class="font-semibold text-sm" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${Utils.sanitizeHTML(t.name)}</p>
              <p class="text-secondary text-xs">${Utils.formatDate(t.date)}</p>
            </div>
            <span class="font-semibold text-sm ${t.type === 'income' ? 'text-success' : 'text-danger'}">${t.type === 'income' ? '+' : '-'} ${Utils.formatCurrency(t.value)}</span>
          </div>
        `).join('') : '<div class="empty-state" style="padding:16px 0"><p class="text-sm">Nenhuma movimentação</p></div>'}
      </div>
    `;
  },

  renderNextExpenses(fixedExpenses) {
    const next = fixedExpenses.slice(0, 5);
    return `
      <div class="card">
        <div class="card-header">
          <h3 class="card-title">Próximas Contas Fixas</h3>
        </div>
        ${next.length > 0 ? next.map(fe => `
          <div class="flex items-center gap-sm py-sm" style="border-bottom: 1px solid var(--border-color)">
            <div style="width: 32px;height:32px;border-radius:50%;background:rgba(108,92,231,0.1);display:flex;align-items:center;justify-content:center;flex-shrink:0">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#6C5CE7" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
            </div>
            <div class="flex-1" style="min-width:0">
              <p class="font-semibold text-sm">${Utils.sanitizeHTML(fe.name)}</p>
              <p class="text-secondary text-xs">Vence dia ${fe.dueDay}</p>
            </div>
            <span class="font-semibold text-sm">${Utils.formatCurrency(fe.value)}</span>
          </div>
        `).join('') : '<div class="empty-state" style="padding:16px 0"><p class="text-sm">Nenhuma conta fixa</p></div>'}
      </div>
    `;
  },

  renderGoalCard(goal) {
    const progress = Utils.calculateProgress(goal.currentValue, goal.targetValue);
    return `
      <div class="goal-card">
        <div class="goal-header">
          <span class="goal-title">${Utils.sanitizeHTML(goal.name)}</span>
          <span class="goal-value">${Utils.formatCurrency(goal.currentValue)}</span>
        </div>
        <div class="goal-progress">
          <div class="goal-progress-bar" style="width:${progress}%"></div>
        </div>
        <div class="goal-info">
          <span>${progress}%</span>
          <span>Meta: ${Utils.formatCurrency(goal.targetValue)}</span>
        </div>
        ${goal.deadline ? `<div class="goal-deadline">Até ${Utils.formatDate(goal.deadline)}</div>` : ''}
      </div>
    `;
  },

  renderCharts(transactions, incomes, expenses, month, year) {
    requestAnimationFrame(() => {
      this.renderExpensePie(expenses);
      this.renderComparison(incomes, expenses, month, year);
      this.renderEvolution(month, year);
    });
  },

  renderExpensePie(expenses) {
    const grouped = Utils.groupBy(expenses, 'categoryId');
    const categories = Storage.getCategories();
    const data = Object.entries(grouped).map(([catId, items]) => {
      const cat = categories.find(c => c.id === catId);
      return {
        label: cat?.name || 'Sem categoria',
        value: Utils.totalByField(items, 'value'),
        color: cat?.color || '#636E72'
      };
    }).sort((a, b) => b.value - a.value);

    if (data.length > 0) {
      Charts.createPieChart('dashboard-expense-pie', data, { showLabels: true });
    }
  },

  renderComparison(incomes, expenses) {
    const incomeByDay = Utils.groupBy(incomes, 'date');
    const expenseByDay = Utils.groupBy(expenses, 'date');
    const allDates = [...new Set([...Object.keys(incomeByDay), ...Object.keys(expenseByDay)])].sort();

    const incomeData = allDates.map(d => ({
      label: d.substring(8, 10),
      value: Utils.totalByField(incomeByDay[d] || [], 'value')
    }));
    const expenseData = allDates.map(d => ({
      label: d.substring(8, 10),
      value: Utils.totalByField(expenseByDay[d] || [], 'value')
    }));

    if (allDates.length > 0) {
      Charts.createComparisonChart('dashboard-comparison', incomeData, expenseData, { showLabels: true });
    }
  },

  renderEvolution(month, year) {
    const months = [];
    for (let i = 5; i >= 0; i--) {
      let m = month - i;
      let y = year;
      if (m < 0) { m += 12; y--; }
      months.push({ month: m, year: y });
    }

    const data = months.map(({ month: m, year: y }) => {
      const tx = Storage.getMonthTransactions(m, y);
      const inc = Utils.totalByField(tx.filter(t => t.type === 'income'), 'value');
      const exp = Utils.totalByField(tx.filter(t => t.type === 'expense'), 'value');
      return {
        label: Utils.getShortMonthName(m),
        value: inc - exp
      };
    });

    Charts.createLineChart('dashboard-evolution', data, { showLabels: true });
  },

  prevMonth() {
    this.currentMonth--;
    if (this.currentMonth < 0) { this.currentMonth = 11; this.currentYear--; }
    this.render();
  },

  nextMonth() {
    this.currentMonth++;
    if (this.currentMonth > 11) { this.currentMonth = 0; this.currentYear++; }
    this.render();
  },

  currentMonthNow() {
    const now = new Date();
    this.currentMonth = now.getMonth();
    this.currentYear = now.getFullYear();
    this.render();
  }
};

window.Dashboard = Dashboard;
