const Reports = {
  reportMonth: new Date().getMonth(),
  reportYear: new Date().getFullYear(),

  render() {
    const container = document.getElementById('reports-content');
    container.innerHTML = `
      <div class="mb-lg">
        <div class="flex items-center justify-between mb-md">
          <div>
            <h1 class="text-xl font-bold">Relatórios</h1>
            <p class="text-secondary text-sm">Análise detalhada das suas finanças</p>
          </div>
        </div>

        <div class="flex items-center gap-sm mb-lg">
          <button class="btn btn-ghost btn-sm" onclick="Reports.prevMonth()">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="15 18 9 12 15 6"/></svg>
          </button>
          <span class="font-semibold" id="report-month-label">${Utils.formatMonthYear(new Date(this.reportYear, this.reportMonth))}</span>
          <button class="btn btn-ghost btn-sm" onclick="Reports.nextMonth()">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"/></svg>
          </button>
          <button class="btn btn-secondary btn-sm" onclick="Reports.currentMonthReport()">Atual</button>
        </div>

        <div class="reports-actions flex gap-sm mb-lg">
          <button class="btn btn-primary btn-sm flex-1" onclick="Reports.generatePDF()">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>
            PDF
          </button>
          <button class="btn btn-secondary btn-sm flex-1" onclick="Reports.exportCSV()">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
            CSV
          </button>
          <button class="btn btn-secondary btn-sm flex-1" onclick="Reports.exportJSON()">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
            JSON
          </button>
          <button class="btn btn-secondary btn-sm flex-1" onclick="Reports.showImportModal()">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
            Importar
          </button>
        </div>
      </div>

      <div id="report-content" class="flex flex-col gap-lg"></div>
    `;

    this.renderReport();
  },

  renderReport() {
    const container = document.getElementById('report-content');
    const { month, year } = { month: this.reportMonth, year: this.reportYear };

    const transactions = Storage.getMonthTransactions(month, year);
    const fixedExpenses = Storage.getFixedExpenses();
    const categories = Storage.getCategories();

    const incomes = transactions.filter(t => t.type === 'income');
    const expenses = transactions.filter(t => t.type === 'expense');

    const totalIncome = Utils.totalByField(incomes, 'value');
    const totalExpense = Utils.totalByField(expenses, 'value');
    const balance = totalIncome - totalExpense;
    const savings = Math.max(0, balance);
    const spendPercent = totalIncome > 0 ? Utils.percentage(totalExpense, totalIncome) : 0;
    const daysInMonth = Utils.daysInMonth(month, year);
    const dailyAvgExpense = daysInMonth > 0 ? totalExpense / daysInMonth : 0;
    const dailyAvgIncome = daysInMonth > 0 ? totalIncome / daysInMonth : 0;

    const sortedIncomes = Utils.sortBy(incomes, 'value', 'desc');
    const sortedExpenses = Utils.sortBy(expenses, 'value', 'desc');

    const expenseByCategory = Utils.groupBy(expenses, 'categoryId');
    const incomeByCategory = Utils.groupBy(incomes, 'categoryId');

    const topExpenseCat = Object.entries(expenseByCategory)
      .sort(([, a], [, b]) => Utils.totalByField(b, 'value') - Utils.totalByField(a, 'value'))[0];
    const topIncomeCat = Object.entries(incomeByCategory)
      .sort(([, a], [, b]) => Utils.totalByField(b, 'value') - Utils.totalByField(a, 'value'))[0];

    const expenseByDay = Utils.groupBy(expenses, 'date');
    const incomeByDay = Utils.groupBy(incomes, 'date');

    let maxExpenseDay = { date: '', value: 0 };
    let maxIncomeDay = { date: '', value: 0 };

    Object.entries(expenseByDay).forEach(([date, items]) => {
      const total = Utils.totalByField(items, 'value');
      if (total > maxExpenseDay.value) { maxExpenseDay = { date, value: total }; }
    });
    Object.entries(incomeByDay).forEach(([date, items]) => {
      const total = Utils.totalByField(items, 'value');
      if (total > maxIncomeDay.value) { maxIncomeDay = { date, value: total }; }
    });

    container.innerHTML = `
      <div class="grid grid-2 grid-4">
        <div class="stat-card">
          <div class="stat-label">Saldo Inicial</div>
          <div class="stat-value" style="font-size:1.1rem">${Utils.formatCurrency(0)}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Receitas</div>
          <div class="stat-value text-success" style="font-size:1.1rem">${Utils.formatCurrency(totalIncome)}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Despesas</div>
          <div class="stat-value text-danger" style="font-size:1.1rem">${Utils.formatCurrency(totalExpense)}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Saldo Final</div>
          <div class="stat-value" style="font-size:1.1rem;color:${balance >= 0 ? 'var(--success)' : 'var(--danger)'}">${Utils.formatCurrency(balance)}</div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <h3 class="card-title">Resumo Executivo</h3>
        </div>
        <div class="grid grid-2" style="gap:var(--spacing-sm)">
          <div class="flex justify-between"><span class="text-secondary">Economia</span><span class="font-semibold text-success">${Utils.formatCurrency(savings)}</span></div>
          <div class="flex justify-between"><span class="text-secondary">% Gasto</span><span class="font-semibold ${spendPercent > 80 ? 'text-danger' : ''}">${spendPercent}%</span></div>
          <div class="flex justify-between"><span class="text-secondary">Média diária gastos</span><span class="font-semibold">${Utils.formatCurrency(dailyAvgExpense)}</span></div>
          <div class="flex justify-between"><span class="text-secondary">Média diária ganhos</span><span class="font-semibold">${Utils.formatCurrency(dailyAvgIncome)}</span></div>
          <div class="flex justify-between"><span class="text-secondary">Movimentações</span><span class="font-semibold">${transactions.length}</span></div>
          <div class="flex justify-between"><span class="text-secondary">Maior receita</span><span class="font-semibold">${sortedIncomes[0] ? Utils.formatCurrency(sortedIncomes[0].value) : '---'}</span></div>
          <div class="flex justify-between"><span class="text-secondary">Maior despesa</span><span class="font-semibold">${sortedExpenses[0] ? Utils.formatCurrency(sortedExpenses[0].value) : '---'}</span></div>
          <div class="flex justify-between"><span class="text-secondary">Economia acumulada</span><span class="font-semibold text-success">${Utils.formatCurrency(savings)}</span></div>
        </div>
      </div>

      <div class="grid grid-2">
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">Despesas por Categoria</h3>
          </div>
          <div class="chart-container" style="height:250px">
            <canvas id="report-expense-pie" class="chart-canvas"></canvas>
          </div>
        </div>
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">Receitas vs Despesas</h3>
          </div>
          <div class="chart-container" style="height:250px">
            <canvas id="report-comparison" class="chart-canvas"></canvas>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <h3 class="card-title">Evolução do Saldo</h3>
        </div>
        <div class="chart-container" style="height:280px">
          <canvas id="report-evolution" class="chart-canvas"></canvas>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <h3 class="card-title">Estatísticas Detalhadas</h3>
        </div>
        <div class="grid grid-2" style="gap:var(--spacing-sm)">
          <div class="flex justify-between"><span class="text-secondary">Categoria que mais gastou</span><span class="font-semibold">${topExpenseCat ? categories.find(c => c.id === topExpenseCat[0])?.name || '---' : '---'}</span></div>
          <div class="flex justify-between"><span class="text-secondary">Categoria que mais recebeu</span><span class="font-semibold">${topIncomeCat ? categories.find(c => c.id === topIncomeCat[0])?.name || '---' : '---'}</span></div>
          <div class="flex justify-between"><span class="text-secondary">Dia de maior gasto</span><span class="font-semibold">${maxExpenseDay.date ? Utils.formatDate(maxExpenseDay.date) + ' (' + Utils.formatCurrency(maxExpenseDay.value) + ')' : '---'}</span></div>
          <div class="flex justify-between"><span class="text-secondary">Dia de maior receita</span><span class="font-semibold">${maxIncomeDay.date ? Utils.formatDate(maxIncomeDay.date) + ' (' + Utils.formatCurrency(maxIncomeDay.value) + ')' : '---'}</span></div>
          <div class="flex justify-between"><span class="text-secondary">Total de registros</span><span class="font-semibold">${transactions.length}</span></div>
          <div class="flex justify-between"><span class="text-secondary">Saldo restante</span><span class="font-semibold">${Utils.formatCurrency(balance)}</span></div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <h3 class="card-title">Receitas do Mês</h3>
        </div>
        ${incomes.length > 0 ? `
          <div style="overflow-x:auto">
            <table style="width:100%;border-collapse:collapse;font-size:var(--font-size-sm)">
              <thead>
                <tr style="border-bottom:2px solid var(--border-color)">
                  <th style="text-align:left;padding:8px">Nome</th>
                  <th style="text-align:left;padding:8px">Categoria</th>
                  <th style="text-align:left;padding:8px">Data</th>
                  <th style="text-align:right;padding:8px">Valor</th>
                </tr>
              </thead>
              <tbody>
                ${incomes.map(t => `
                  <tr style="border-bottom:1px solid var(--border-color)">
                    <td style="padding:8px;font-weight:500">${Utils.sanitizeHTML(t.name)}</td>
                    <td style="padding:8px;color:var(--text-secondary)">${categories.find(c => c.id === t.categoryId)?.name || '---'}</td>
                    <td style="padding:8px;color:var(--text-secondary)">${Utils.formatDate(t.date)}</td>
                    <td style="padding:8px;text-align:right;font-weight:600;color:var(--success)">${Utils.formatCurrency(t.value)}</td>
                  </tr>
                `).join('')}
              </tbody>
              <tfoot>
                <tr style="border-top:2px solid var(--border-color);font-weight:700">
                  <td style="padding:8px" colspan="3">Total</td>
                  <td style="padding:8px;text-align:right;color:var(--success)">${Utils.formatCurrency(totalIncome)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        ` : '<div class="empty-state"><p>Nenhuma receita no período</p></div>'}
      </div>

      <div class="card">
        <div class="card-header">
          <h3 class="card-title">Despesas do Mês</h3>
        </div>
        ${expenses.length > 0 ? `
          <div style="overflow-x:auto">
            <table style="width:100%;border-collapse:collapse;font-size:var(--font-size-sm)">
              <thead>
                <tr style="border-bottom:2px solid var(--border-color)">
                  <th style="text-align:left;padding:8px">Nome</th>
                  <th style="text-align:left;padding:8px">Categoria</th>
                  <th style="text-align:left;padding:8px">Data</th>
                  <th style="text-align:right;padding:8px">Valor</th>
                </tr>
              </thead>
              <tbody>
                ${expenses.map(t => `
                  <tr style="border-bottom:1px solid var(--border-color)">
                    <td style="padding:8px;font-weight:500">${Utils.sanitizeHTML(t.name)}</td>
                    <td style="padding:8px;color:var(--text-secondary)">${categories.find(c => c.id === t.categoryId)?.name || '---'}</td>
                    <td style="padding:8px;color:var(--text-secondary)">${Utils.formatDate(t.date)}</td>
                    <td style="padding:8px;text-align:right;font-weight:600;color:var(--danger)">${Utils.formatCurrency(t.value)}</td>
                  </tr>
                `).join('')}
              </tbody>
              <tfoot>
                <tr style="border-top:2px solid var(--border-color);font-weight:700">
                  <td style="padding:8px" colspan="3">Total</td>
                  <td style="padding:8px;text-align:right;color:var(--danger)">${Utils.formatCurrency(totalExpense)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        ` : '<div class="empty-state"><p>Nenhuma despesa no período</p></div>'}
      </div>

      <div class="card">
        <div class="card-header">
          <h3 class="card-title">Contas Fixas</h3>
        </div>
        ${fixedExpenses.length > 0 ? `
          <div style="overflow-x:auto">
            <table style="width:100%;border-collapse:collapse;font-size:var(--font-size-sm)">
              <thead>
                <tr style="border-bottom:2px solid var(--border-color)">
                  <th style="text-align:left;padding:8px">Nome</th>
                  <th style="text-align:left;padding:8px">Valor</th>
                  <th style="text-align:left;padding:8px">Vencimento</th>
                  <th style="text-align:left;padding:8px">Situação</th>
                </tr>
              </thead>
              <tbody>
                ${fixedExpenses.map(fe => `
                  <tr style="border-bottom:1px solid var(--border-color)">
                    <td style="padding:8px;font-weight:500">${Utils.sanitizeHTML(fe.name)}</td>
                    <td style="padding:8px;font-weight:600">${Utils.formatCurrency(fe.value)}</td>
                    <td style="padding:8px;color:var(--text-secondary)">Dia ${fe.dueDay}</td>
                    <td style="padding:8px"><span class="badge ${fe.status === 'paid' ? 'badge-success' : fe.status === 'pending' ? 'badge-warning' : 'badge-danger'}">${fe.status === 'paid' ? 'Paga' : fe.status === 'pending' ? 'Pendente' : 'Atrasada'}</span></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        ` : '<div class="empty-state"><p>Nenhuma conta fixa cadastrada</p></div>'}
      </div>
    `;

    this.renderCharts(transactions, incomes, expenses);
  },

  renderCharts(transactions, incomes, expenses) {
    requestAnimationFrame(() => {
      const expenseByCat = Utils.groupBy(expenses, 'categoryId');
      const categories = Storage.getCategories();
      const pieData = Object.entries(expenseByCat).map(([catId, items]) => {
        const cat = categories.find(c => c.id === catId);
        return { label: cat?.name || 'Sem categoria', value: Utils.totalByField(items, 'value'), color: cat?.color || '#636E72' };
      }).sort((a, b) => b.value - a.value);

      if (pieData.length > 0) Charts.createPieChart('report-expense-pie', pieData, { showLabels: true });

      const incomeByDay = Utils.groupBy(incomes, 'date');
      const expenseByDay = Utils.groupBy(expenses, 'date');
      const allDates = [...new Set([...Object.keys(incomeByDay), ...Object.keys(expenseByDay)])].sort();

      if (allDates.length > 0) {
        const incData = allDates.map(d => ({ label: d.substring(8, 10), value: Utils.totalByField(incomeByDay[d] || [], 'value') }));
        const expData = allDates.map(d => ({ label: d.substring(8, 10), value: Utils.totalByField(expenseByDay[d] || [], 'value') }));
        Charts.createComparisonChart('report-comparison', incData, expData, { showLabels: true });
      }

      const balanceByDay = allDates.map(d => {
        const inc = Utils.totalByField(incomeByDay[d] || [], 'value');
        const exp = Utils.totalByField(expenseByDay[d] || [], 'value');
        return { label: d.substring(8, 10), value: inc - exp };
      });
      if (balanceByDay.length > 0) Charts.createLineChart('report-evolution', balanceByDay, { showLabels: true });
    });
  },

  prevMonth() {
    this.reportMonth--;
    if (this.reportMonth < 0) { this.reportMonth = 11; this.reportYear--; }
    this.updateLabel();
    this.renderReport();
  },

  nextMonth() {
    this.reportMonth++;
    if (this.reportMonth > 11) { this.reportMonth = 0; this.reportYear++; }
    this.updateLabel();
    this.renderReport();
  },

  currentMonthReport() {
    const now = new Date();
    this.reportMonth = now.getMonth();
    this.reportYear = now.getFullYear();
    this.updateLabel();
    this.renderReport();
  },

  updateLabel() {
    const label = document.getElementById('report-month-label');
    if (label) label.textContent = Utils.formatMonthYear(new Date(this.reportYear, this.reportMonth));
  },

  showImportModal() {
    const modal = document.getElementById('modal-overlay');
    const body = document.getElementById('modal-body');
    const title = document.getElementById('modal-title');
    title.textContent = 'Importar Dados';

    body.innerHTML = `
      <div class="flex flex-col gap-md">
        <p class="text-secondary">Selecione um arquivo CSV ou JSON para importar as movimentações.</p>

        <div class="card" style="border:2px dashed var(--border-color);text-align:center;padding:var(--spacing-xl)">
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--primary)" stroke-width="1.5" style="margin:0 auto 16px">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>
          </svg>
          <p class="font-semibold mb-sm">Clique para selecionar ou arraste o arquivo</p>
          <input type="file" id="import-file" accept=".csv,.json" style="display:none" onchange="Reports.handleImport(this.files[0])">
          <button class="btn btn-primary" onclick="document.getElementById('import-file').click()">Selecionar Arquivo</button>
        </div>

        <div class="text-secondary text-xs">
          <p class="font-semibold mb-xs">Formatos aceitos:</p>
          <p>CSV: Nome;Tipo;Valor;Data;Categoria;Status</p>
          <p>JSON: array de objetos com campos name, type, value, date, categoryId, status</p>
        </div>
      </div>
    `;

    const dropZone = body.querySelector('.card');
    dropZone.addEventListener('dragover', (e) => {
      e.preventDefault();
      dropZone.style.borderColor = 'var(--primary)';
    });
    dropZone.addEventListener('dragleave', () => {
      dropZone.style.borderColor = 'var(--border-color)';
    });
    dropZone.addEventListener('drop', (e) => {
      e.preventDefault();
      dropZone.style.borderColor = 'var(--border-color)';
      const file = e.dataTransfer.files[0];
      if (file) this.handleImport(file);
    });

    Modal.open();
  },

  handleImport(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const content = e.target.result;
        if (file.name.endsWith('.csv')) {
          this.importCSV(content);
        } else if (file.name.endsWith('.json')) {
          this.importJSON(content);
        } else {
          App.showToast('Formato não suportado. Use CSV ou JSON.', 'error');
        }
      } catch (err) {
        App.showToast('Erro ao processar arquivo: ' + err.message, 'error');
      }
    };
    reader.readAsText(file);
  },

  importCSV(content) {
    const lines = content.split('\n').filter(l => l.trim());
    if (lines.length < 2) {
      App.showToast('Arquivo CSV vazio ou inválido.', 'error');
      return;
    }

    const categories = Storage.getCategories();
    let imported = 0;
    let errors = 0;

    lines.slice(1).forEach(line => {
      try {
        const parts = line.split(';').map(p => p.trim().replace(/^"|"$/g, ''));
        if (parts.length < 4) { errors++; return; }

        const name = parts[0];
        const type = parts[1].toLowerCase().includes('receita') ? 'income' : 'expense';
        const value = parseFloat(parts[2].replace(',', '.')) || 0;
        const date = parts[3] || Utils.today();
        const categoryName = parts[4] || '';
        const status = (parts[5] || 'paid').toLowerCase();

        let categoryId = '';
        if (categoryName) {
          const found = categories.find(c => c.name.toLowerCase() === categoryName.toLowerCase() && c.type === type);
          if (found) categoryId = found.id;
        }
        if (!categoryId) {
          const defaultCat = categories.find(c => c.type === type);
          categoryId = defaultCat?.id || (type === 'income' ? 'cat_1' : 'cat_6');
        }

        if (name && value > 0) {
          Storage.saveTransaction({
            id: Utils.generateId(),
            name,
            type,
            value,
            date,
            time: '00:00',
            categoryId,
            status: status === 'paid' ? 'paid' : 'pending',
            paymentMethod: '',
            description: '',
            observation: '',
            recurring: false,
            userId: Storage.getCurrentUser()?.id || '',
            userName: Storage.getCurrentUser()?.name || 'Importado'
          });
          imported++;
        } else {
          errors++;
        }
      } catch {
        errors++;
      }
    });

    Modal.close();
    App.showToast(`${imported} registro(s) importado(s)${errors > 0 ? ` (${errors} erro(s))` : ''}.`, 'success');
    this.renderReport();
  },

  importJSON(content) {
    const data = JSON.parse(content);
    const items = Array.isArray(data) ? data : (data.transactions || [data]);
    const categories = Storage.getCategories();
    let imported = 0;
    let errors = 0;

    items.forEach(item => {
      try {
        const name = item.name || item.nome;
        const type = item.type || item.tipo || 'expense';
        const value = parseFloat(item.value || item.valor) || 0;
        const date = item.date || item.data || Utils.today();
        const categoryId = item.categoryId || '';
        const status = item.status || 'paid';

        let finalCategoryId = categoryId;
        if (!finalCategoryId || !categories.find(c => c.id === finalCategoryId)) {
          const defaultCat = categories.find(c => c.type === type);
          finalCategoryId = defaultCat?.id || (type === 'income' ? 'cat_1' : 'cat_6');
        }

        if (name && value > 0) {
          Storage.saveTransaction({
            id: Utils.generateId(),
            name,
            type,
            value,
            date,
            time: item.time || item.hora || '00:00',
            categoryId: finalCategoryId,
            status,
            paymentMethod: item.paymentMethod || item.formaPagamento || '',
            description: item.description || item.descricao || '',
            observation: item.observation || item.observacoes || '',
            recurring: item.recurring || item.recorrente || false,
            userId: Storage.getCurrentUser()?.id || '',
            userName: Storage.getCurrentUser()?.name || 'Importado'
          });
          imported++;
        } else {
          errors++;
        }
      } catch {
        errors++;
      }
    });

    Modal.close();
    App.showToast(`${imported} registro(s) importado(s)${errors > 0 ? ` (${errors} erro(s))` : ''}.`, 'success');
    this.renderReport();
  },

  generatePDF() {
    PDFGenerator.generate(this.reportMonth, this.reportYear);
  },

  exportCSV() {
    const transactions = Storage.getMonthTransactions(this.reportMonth, this.reportYear);
    const categories = Storage.getCategories();
    const headers = ['Nome', 'Tipo', 'Categoria', 'Valor', 'Data', 'Hora', 'Status', 'Descrição'];
    const rows = transactions.map(t => [
      `"${t.name}"`,
      t.type === 'income' ? 'Receita' : 'Despesa',
      `"${categories.find(c => c.id === t.categoryId)?.name || ''}"`,
      t.value.toString().replace('.', ','),
      t.date,
      t.time || '',
      t.status || '',
      `"${(t.description || '').replace(/"/g, '""')}"`
    ]);
    const csv = [headers.join(';'), ...rows.map(r => r.join(';'))].join('\n');
    Utils.downloadFile(csv, `relatorio-${Utils.getMonthName(this.reportMonth)}-${this.reportYear}.csv`, 'text/csv;charset=utf-8');
    App.showToast('CSV exportado com sucesso!', 'success');
  },

  exportJSON() {
    const transactions = Storage.getMonthTransactions(this.reportMonth, this.reportYear);
    const data = {
      reportDate: Utils.nowISO(),
      month: this.reportMonth,
      year: this.reportYear,
      monthName: Utils.getMonthName(this.reportMonth),
      transactions,
      summary: {
        totalIncome: Utils.totalByField(transactions.filter(t => t.type === 'income'), 'value'),
        totalExpense: Utils.totalByField(transactions.filter(t => t.type === 'expense'), 'value'),
        balance: Utils.totalByField(transactions.filter(t => t.type === 'income'), 'value') - Utils.totalByField(transactions.filter(t => t.type === 'expense'), 'value')
      }
    };
    Utils.downloadFile(JSON.stringify(data, null, 2), `relatorio-${Utils.getMonthName(this.reportMonth)}-${this.reportYear}.json`, 'application/json');
    App.showToast('JSON exportado com sucesso!', 'success');
  }
};

window.Reports = Reports;
