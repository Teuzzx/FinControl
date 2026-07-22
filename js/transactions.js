const Transactions = {
  currentFilter: 'all',
  searchQuery: '',
  sortBy: 'date',
  sortOrder: 'desc',

  render() {
    const container = document.getElementById('transactions-content');
    container.innerHTML = `
      <div class="mb-lg">
        <div class="flex items-center justify-between mb-md">
          <div>
            <h1 class="text-xl font-bold">Movimentações</h1>
            <p class="text-secondary text-sm">Gerencie suas receitas e despesas</p>
          </div>
          <button class="btn btn-primary btn-sm" onclick="Transactions.showAddModal()">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            Nova
          </button>
        </div>

        <div class="flex flex-col gap-sm mb-md">
          <div class="flex gap-sm">
            <div class="flex-1" style="position:relative">
              <svg style="position:absolute;left:12px;top:50%;transform:translateY(-50%);color:var(--text-tertiary)" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
              <input class="form-input" style="padding-left:36px" type="text" id="transaction-search" placeholder="Pesquisar movimentações..." oninput="Transactions.handleSearch(this.value)">
            </div>
            <button class="btn btn-ghost btn-icon" onclick="Transactions.toggleFilters()" aria-label="Filtros">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg>
            </button>
          </div>

          <div id="transaction-filters" style="display:none">
            <div class="flex flex-wrap gap-sm">
              <select class="form-select" style="width:auto;min-width:120px;flex:1" id="filter-type" onchange="Transactions.applyFilters()">
                <option value="all">Todos</option>
                <option value="income">Receitas</option>
                <option value="expense">Despesas</option>
              </select>
              <select class="form-select" style="width:auto;min-width:120px;flex:1" id="filter-category" onchange="Transactions.applyFilters()">
                <option value="all">Categorias</option>
                ${Storage.getCategories().map(c => `<option value="${c.id}">${c.name}</option>`).join('')}
              </select>
              <select class="form-select" style="width:auto;min-width:120px;flex:1" id="filter-status" onchange="Transactions.applyFilters()">
                <option value="all">Status</option>
                <option value="paid">Pago</option>
                <option value="pending">Pendente</option>
              </select>
            </div>
          </div>

          <div class="flex gap-sm flex-wrap">
            ${['all', 'income', 'expense'].map(type => `
              <button class="btn btn-sm ${this.currentFilter === type ? 'btn-primary' : 'btn-secondary'}" onclick="Transactions.setFilter('${type}')">
                ${type === 'all' ? 'Todas' : type === 'income' ? 'Receitas' : 'Despesas'}
              </button>
            `).join('')}
          </div>

          <div class="flex items-center justify-between">
            <div class="flex gap-sm items-center">
              <label class="text-secondary text-xs">Ordenar:</label>
              <select class="form-select" style="width:auto;min-width:100px;font-size:12px;padding:6px 28px 6px 8px" onchange="Transactions.setSort(this.value)">
                <option value="date">Data</option>
                <option value="value">Valor</option>
                <option value="name">Nome</option>
              </select>
              <button class="btn btn-ghost btn-icon btn-sm" onclick="Transactions.toggleOrder()" aria-label="Ordenar">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  ${this.sortOrder === 'desc' ? '<polyline points="6 9 12 15 18 9"/>' : '<polyline points="18 15 12 9 6 15"/>'}
                </svg>
              </button>
            </div>
          </div>
        </div>
      </div>

      <div id="transactions-list"></div>
    `;

    this.renderList();
  },

  renderList() {
    const list = document.getElementById('transactions-list');
    if (!list) return;
    const user = Storage.getCurrentUser();

    let transactions = Storage.getTransactions();

    if (this.currentFilter !== 'all') {
      transactions = transactions.filter(t => t.type === this.currentFilter);
    }

    if (this.searchQuery) {
      const q = this.searchQuery.toLowerCase();
      transactions = transactions.filter(t =>
        t.name.toLowerCase().includes(q) ||
        (t.description || '').toLowerCase().includes(q) ||
        (t.observation || '').toLowerCase().includes(q)
      );
    }

    const typeFilter = document.getElementById('filter-type')?.value;
    const categoryFilter = document.getElementById('filter-category')?.value;
    const statusFilter = document.getElementById('filter-status')?.value;

    if (typeFilter && typeFilter !== 'all') {
      transactions = transactions.filter(t => t.type === typeFilter);
    }
    if (categoryFilter && categoryFilter !== 'all') {
      transactions = transactions.filter(t => t.categoryId === categoryFilter);
    }
    if (statusFilter && statusFilter !== 'all') {
      transactions = transactions.filter(t => t.status === statusFilter);
    }

    transactions = Utils.sortBy(transactions, this.sortBy, this.sortOrder);

    const categories = Storage.getCategories();
    const totalIncome = Utils.totalByField(transactions.filter(t => t.type === 'income'), 'value');
    const totalExpense = Utils.totalByField(transactions.filter(t => t.type === 'expense'), 'value');

    list.innerHTML = `
      <div class="flex items-center justify-between mb-md p-sm" style="background:var(--bg-secondary);border-radius:var(--border-radius-sm)">
        <span class="text-sm font-semibold text-success">+ ${Utils.formatCurrency(totalIncome)}</span>
        <span class="text-sm text-secondary">${transactions.length} registro(s)</span>
        <span class="text-sm font-semibold text-danger">- ${Utils.formatCurrency(totalExpense)}</span>
      </div>

      ${transactions.length > 0 ? transactions.map(t => {
        const cat = categories.find(c => c.id === t.categoryId);
        return `
          <div class="transaction-row card mb-sm" style="cursor:pointer" onclick="Transactions.showDetail('${t.id}')" role="button" tabindex="0" aria-label="Detalhes da transação">
            <div class="flex items-center gap-md">
              <div style="width:40px;height:40px;border-radius:var(--border-radius-sm);background:${cat?.color || '#636E72'}15;display:flex;align-items:center;justify-content:center;flex-shrink:0">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="${cat?.color || '#636E72'}" stroke-width="2">
                  ${t.type === 'income' ? '<polyline points="23 18 13.5 8.5 8.5 13.5 1 6"/><polyline points="17 18 23 18 23 12"/>' : '<polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/>'}
                </svg>
              </div>
              <div class="flex-1" style="min-width:0">
                <p class="font-semibold">${Utils.sanitizeHTML(t.name)}</p>
                <p class="text-secondary text-xs">${cat?.name || 'Sem categoria'} • ${Utils.formatDate(t.date)}</p>
              </div>
              <div class="text-right">
                <p class="font-bold ${t.type === 'income' ? 'text-success' : 'text-danger'}">
                  ${t.type === 'income' ? '+' : '-'} ${Utils.formatCurrency(t.value)}
                </p>
                <span class="badge ${t.status === 'paid' ? 'badge-success' : 'badge-warning'}">${t.status === 'paid' ? 'Pago' : t.status === 'pending' ? 'Pendente' : 'Atrasado'}</span>
              </div>
            </div>
          </div>
        `;
      }).join('') : `
        <div class="empty-state">
          <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="12" r="10"/><path d="M16 16s-1.5-2-4-2-4 2-4 2"/><line x1="9" y1="9" x2="9.01" y2="9"/><line x1="15" y1="9" x2="15.01" y2="9"/></svg>
          <h3>Nenhuma movimentação</h3>
          <p>Comece registrando sua primeira receita ou despesa.</p>
          <button class="btn btn-primary mt-md" onclick="Transactions.showAddModal()">Criar movimentação</button>
        </div>
      `}
    `;
  },

  setFilter(type) {
    this.currentFilter = type;
    this.renderList();
  },

  handleSearch: Utils.debounce(function (value) {
    this.searchQuery = value;
    this.renderList();
  }, 300),

  setSort(field) {
    this.sortBy = field;
    this.renderList();
  },

  toggleOrder() {
    this.sortOrder = this.sortOrder === 'desc' ? 'asc' : 'desc';
    this.renderList();
  },

  toggleFilters() {
    const el = document.getElementById('transaction-filters');
    el.style.display = el.style.display === 'none' ? 'block' : 'none';
  },

  applyFilters() {
    this.renderList();
  },

  showAddModal(type = null) {
    const categories = Storage.getCategories();
    const user = Storage.getCurrentUser();

    const modal = document.getElementById('modal-overlay');
    const body = document.getElementById('modal-body');
    const title = document.getElementById('modal-title');

    title.textContent = 'Nova Movimentação';

    body.innerHTML = `
      <form id="transaction-form" onsubmit="Transactions.handleSave(event)">
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Tipo</label>
            <select class="form-select" id="tx-type" required onchange="Transactions.updateCategoryOptions()">
              <option value="income" ${type === 'income' ? 'selected' : ''}>Receita</option>
              <option value="expense" ${type === 'expense' ? 'selected' : ''}>Despesa</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Status</label>
            <select class="form-select" id="tx-status">
              <option value="paid">Pago</option>
              <option value="pending">Pendente</option>
            </select>
          </div>
        </div>

        <div class="form-group">
          <label class="form-label">Nome</label>
          <input class="form-input" type="text" id="tx-name" placeholder="Ex: Salário, Mercado..." required>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Valor</label>
            <input class="form-input" type="number" id="tx-value" step="0.01" min="0" placeholder="0,00" required>
          </div>
          <div class="form-group">
            <label class="form-label">Categoria</label>
            <select class="form-select" id="tx-category" required></select>
          </div>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Data</label>
            <input class="form-input" type="date" id="tx-date" value="${Utils.today()}" required>
          </div>
          <div class="form-group">
            <label class="form-label">Hora</label>
            <input class="form-input" type="time" id="tx-time" value="${new Date().toTimeString().substring(0, 5)}">
          </div>
        </div>

        <div class="form-group">
          <label class="form-label">Forma de ${type === 'income' ? 'recebimento' : 'pagamento'}</label>
          <select class="form-select" id="tx-payment">
            <option value="">Selecione</option>
            ${type === 'income' ? `
              <option value="pix">PIX</option>
              <option value="ted">TED</option>
              <option value="dinheiro">Dinheiro</option>
              <option value="cheque">Cheque</option>
              <option value="outros">Outros</option>
            ` : `
              <option value="pix">PIX</option>
              <option value="credito">Cartão de Crédito</option>
              <option value="debito">Cartão de Débito</option>
              <option value="dinheiro">Dinheiro</option>
              <option value="boleto">Boleto</option>
              <option value="outros">Outros</option>
            `}
          </select>
        </div>

        <div id="tx-installments-container" style="display:none">
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">Parcelas</label>
              <input class="form-input" type="number" id="tx-installments" min="1" max="120" value="1">
            </div>
            <div class="form-group">
              <label class="form-label">Nº da Parcela</label>
              <input class="form-input" type="number" id="tx-installment-number" min="1" value="1">
            </div>
          </div>
        </div>

        <div class="form-group">
          <label class="form-label">Descrição</label>
          <textarea class="form-textarea" id="tx-description" placeholder="Descrição opcional..." rows="2"></textarea>
        </div>

        <div class="form-group">
          <label class="form-label">Observações</label>
          <textarea class="form-textarea" id="tx-observation" placeholder="Observações opcionais..." rows="2"></textarea>
        </div>

        <div class="form-checkbox mb-md">
          <input type="checkbox" id="tx-recurring">
          <label for="tx-recurring">Movimentação recorrente</label>
        </div>

        <input type="hidden" id="tx-id" value="">
        <input type="hidden" id="tx-user-id" value="${user?.id || ''}">

        <div class="form-actions">
          <button type="button" class="btn btn-secondary" onclick="Modal.close()">Cancelar</button>
          <button type="submit" class="btn btn-primary">Salvar</button>
        </div>
      </form>
    `;

    this.updateCategoryOptions();
    document.getElementById('tx-type').addEventListener('change', () => {
      document.getElementById('tx-installments-container').style.display =
        document.getElementById('tx-type').value === 'expense' ? 'block' : 'none';
      const paymentSelect = document.getElementById('tx-payment');
      const type = document.getElementById('tx-type').value;
      paymentSelect.innerHTML = `
        <option value="">Selecione</option>
        ${type === 'income' ? `
          <option value="pix">PIX</option>
          <option value="ted">TED</option>
          <option value="dinheiro">Dinheiro</option>
          <option value="cheque">Cheque</option>
          <option value="outros">Outros</option>
        ` : `
          <option value="pix">PIX</option>
          <option value="credito">Cartão de Crédito</option>
          <option value="debito">Cartão de Débito</option>
          <option value="dinheiro">Dinheiro</option>
          <option value="boleto">Boleto</option>
          <option value="outros">Outros</option>
        `}
      `;
    });

    Modal.open();
  },

  updateCategoryOptions() {
    const type = document.getElementById('tx-type').value;
    const categories = Storage.getCategories().filter(c => c.type === type);
    const select = document.getElementById('tx-category');
    select.innerHTML = categories.map(c => `<option value="${c.id}" style="--cat-color:${c.color}">${c.name}</option>`).join('');
  },

  async handleSave(e) {
    e.preventDefault();
    const id = document.getElementById('tx-id').value || Utils.generateId();
    const user = Storage.getCurrentUser();

    const transaction = {
      id,
      type: document.getElementById('tx-type').value,
      name: document.getElementById('tx-name').value.trim(),
      value: parseFloat(document.getElementById('tx-value').value) || 0,
      categoryId: document.getElementById('tx-category').value,
      date: document.getElementById('tx-date').value,
      time: document.getElementById('tx-time').value || '00:00',
      paymentMethod: document.getElementById('tx-payment').value,
      description: document.getElementById('tx-description').value.trim(),
      observation: document.getElementById('tx-observation').value.trim(),
      status: document.getElementById('tx-status').value,
      recurring: document.getElementById('tx-recurring').checked,
      userId: user?.id || '',
      userName: user?.name || 'Usuário',
      updatedAt: Utils.nowISO()
    };

    if (transaction.type === 'expense') {
      transaction.installments = parseInt(document.getElementById('tx-installments')?.value) || 1;
      transaction.installmentNumber = parseInt(document.getElementById('tx-installment-number')?.value) || 1;
    }

    if (!transaction.name || transaction.value <= 0) {
      App.showToast('Preencha todos os campos obrigatórios.', 'error');
      return;
    }

    await Storage.saveTransaction(transaction);
    Modal.close();
    if (document.getElementById('page-transactions').classList.contains('active')) {
      this.renderList();
    } else {
      App.navigate('transactions');
    }
    App.showToast('Movimentação salva com sucesso!', 'success');
  },

  showDetail(id) {
    const t = Storage.getTransaction(id);
    if (!t) return;
    const cat = Storage.getCategories().find(c => c.id === t.categoryId);

    const modal = document.getElementById('modal-overlay');
    const body = document.getElementById('modal-body');
    const title = document.getElementById('modal-title');
    title.textContent = 'Detalhes da Movimentação';

    body.innerHTML = `
      <div class="flex flex-col gap-md">
        <div class="flex items-center gap-md">
          <div style="width:56px;height:56px;border-radius:var(--border-radius-md);background:${cat?.color || '#636E72'}15;display:flex;align-items:center;justify-content:center">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="${cat?.color || '#636E72'}" stroke-width="2">
              ${t.type === 'income' ? '<polyline points="23 18 13.5 8.5 8.5 13.5 1 6"/><polyline points="17 18 23 18 23 12"/>' : '<polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/>'}
            </svg>
          </div>
          <div>
            <h3 style="font-size:1.3rem;font-weight:700">${Utils.sanitizeHTML(t.name)}</h3>
            <span class="badge ${t.type === 'income' ? 'badge-success' : 'badge-danger'}">${t.type === 'income' ? 'Receita' : 'Despesa'}</span>
          </div>
        </div>

        <div style="padding:var(--spacing-md);background:var(--bg-secondary);border-radius:var(--border-radius-sm)">
          <p style="font-size:2rem;font-weight:800;color:${t.type === 'income' ? 'var(--success)' : 'var(--danger)'}">
            ${t.type === 'income' ? '+' : '-'} ${Utils.formatCurrency(t.value)}
          </p>
        </div>

        <div class="grid grid-2" style="gap:var(--spacing-sm)">
          <div><span class="text-secondary text-xs">Categoria</span><p class="font-semibold">${cat?.name || 'Sem categoria'}</p></div>
          <div><span class="text-secondary text-xs">Data</span><p class="font-semibold">${Utils.formatDate(t.date)}</p></div>
          <div><span class="text-secondary text-xs">Hora</span><p class="font-semibold">${t.time || '---'}</p></div>
          <div><span class="text-secondary text-xs">Status</span><p class="font-semibold">${t.status === 'paid' ? 'Pago' : t.status === 'pending' ? 'Pendente' : 'Atrasado'}</p></div>
          <div><span class="text-secondary text-xs">Forma</span><p class="font-semibold">${t.paymentMethod || '---'}</p></div>
          <div><span class="text-secondary text-xs">Usuário</span><p class="font-semibold">${t.userName || '---'}</p></div>
        </div>

        ${t.description ? `
          <div><span class="text-secondary text-xs">Descrição</span><p>${Utils.sanitizeHTML(t.description)}</p></div>
        ` : ''}
        ${t.observation ? `
          <div><span class="text-secondary text-xs">Observações</span><p>${Utils.sanitizeHTML(t.observation)}</p></div>
        ` : ''}

        ${t.installments > 1 ? `
          <div><span class="text-secondary text-xs">Parcelamento</span><p>${t.installmentNumber}/${t.installments}</p></div>
        ` : ''}

        <div class="text-secondary text-xs">
          Criado em: ${Utils.formatDateTime(t.createdAt)}<br>
          ${t.updatedAt ? `Atualizado em: ${Utils.formatDateTime(t.updatedAt)}` : ''}
        </div>

        <div class="flex gap-sm">
          <button class="btn btn-primary flex-1" onclick="Transactions.showEditModal('${t.id}')">Editar</button>
          <button class="btn btn-danger flex-1" onclick="Transactions.confirmDelete('${t.id}')">Excluir</button>
        </div>
      </div>
    `;

    Modal.open();
  },

  showEditModal(id) {
    const t = Storage.getTransaction(id);
    if (!t) return;

    this.showAddModal(t.type);
    document.getElementById('modal-title').textContent = 'Editar Movimentação';
    document.getElementById('tx-id').value = t.id;
    document.getElementById('tx-name').value = t.name;
    document.getElementById('tx-value').value = t.value;
    document.getElementById('tx-date').value = t.date;
    document.getElementById('tx-time').value = t.time || '';
    document.getElementById('tx-category').value = t.categoryId;
    document.getElementById('tx-status').value = t.status || 'paid';
    document.getElementById('tx-payment').value = t.paymentMethod || '';
    document.getElementById('tx-description').value = t.description || '';
    document.getElementById('tx-observation').value = t.observation || '';
    document.getElementById('tx-recurring').checked = t.recurring || false;
    document.getElementById('tx-type').value = t.type;

    if (t.type === 'expense' && t.installments) {
      document.getElementById('tx-installments-container').style.display = 'block';
      document.getElementById('tx-installments').value = t.installments;
      document.getElementById('tx-installment-number').value = t.installmentNumber || 1;
    }

    this.updateCategoryOptions();
    document.getElementById('tx-category').value = t.categoryId;
  },

  confirmDelete(id) {
    App.showConfirm('Excluir movimentação', 'Tem certeza que deseja excluir esta movimentação?', () => {
      Storage.deleteTransaction(id);
      Modal.close();
      this.renderList();
      App.showToast('Movimentação excluída.', 'success');
    });
  }
};

window.Transactions = Transactions;
