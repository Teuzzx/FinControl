const App = {
  currentPage: 'dashboard',

  async init() {
    Storage.init();
    Theme.init();

    const isLoggedIn = Auth.init();
    if (isLoggedIn) {
      this.initializeApp(Storage.getCurrentUser());
    } else {
      Auth.showAuthPage();
      Auth.renderAuthForms();
    }

    this.setupNavigation();
    this.setupGlobalListeners();
  },

  async initializeApp(user) {
    Theme.apply();
    Auth.showApp();
    if (SupabaseService.isReady() && SupabaseService.isAuthenticated()) {
      await Storage.refreshFromSupabase();
    }
    this.renderNavigation();
    this.navigate('dashboard');
    this.setAppBar(user);
  },

  setupNavigation() {
    document.getElementById('main-nav').addEventListener('click', (e) => {
      const item = e.target.closest('.nav-item');
      if (!item) return;
      const page = item.dataset.page;
      if (page === 'logout') {
        Auth.logout();
        return;
      }
      this.navigate(page);
    });
  },

  setupGlobalListeners() {
    window.addEventListener('resize', Utils.throttle(() => {
      Charts.resizeAll();
    }, 200));

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        Modal.close();
      }
    });

    window.addEventListener('popstate', () => {
      const page = window.location.hash.replace('#', '') || 'dashboard';
      if (document.querySelector(`[data-page="${page}"]`)) {
        this.navigate(page);
      }
    });
  },

  navigate(page) {
    if (page === 'logout') {
      Auth.logout();
      return;
    }

    this.currentPage = page;
    window.location.hash = page;

    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));

    const targetPage = document.getElementById(`page-${page}`);
    const targetNav = document.querySelector(`[data-page="${page}"]`);

    if (targetPage) targetPage.classList.add('active');
    if (targetNav) targetNav.classList.add('active');

    this.renderDeviceInfo();

    const showFab = ['dashboard', 'transactions'].includes(page);
    document.getElementById('fab-btn').style.display = showFab ? 'flex' : 'none';

    switch (page) {
      case 'dashboard':
        Dashboard.render();
        break;
      case 'transactions':
        Transactions.render();
        break;
      case 'fixed-expenses':
        FixedExpenses.render();
        break;
      case 'goals':
        Goals.render();
        break;
      case 'categories':
        Categories.render();
        break;
      case 'reports':
        Reports.render();
        break;
      case 'history':
        History.render();
        break;
      case 'shared':
        Shared.render();
        break;
      case 'settings':
        Settings.render();
        break;
    }
  },

  showQuickAdd() {
    Transactions.showAddModal();
  },

  setAppBar(user) {
    const appBar = document.getElementById('app-bar');
    if (appBar && user) {
      appBar.innerHTML = `
        <div class="flex items-center justify-between" style="padding: 0 var(--spacing-lg);height:100%">
          <div class="flex items-center gap-sm">
            <span style="font-weight:800;font-size:1.2rem;background:linear-gradient(135deg,var(--primary),var(--secondary));-webkit-background-clip:text;-webkit-text-fill-color:transparent">FinControl</span>
          </div>
          <div class="flex items-center gap-md">
            <button class="btn btn-ghost btn-icon btn-sm" onclick="Theme.toggle()" aria-label="Alternar tema">
              <svg id="theme-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                ${document.documentElement.getAttribute('data-theme') === 'dark' ?
                  '<circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>' :
                  '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>'}
              </svg>
            </button>
            <div class="flex items-center gap-sm" style="cursor:pointer" onclick="App.navigate('settings')">
              <div style="width:32px;height:32px;border-radius:50%;background:var(--primary);display:flex;align-items:center;justify-content:center;color:white;font-weight:700;font-size:0.85rem">
                ${(user.name || user.email || 'U')[0].toUpperCase()}
              </div>
            </div>
          </div>
        </div>
      `;
    }
  },

  renderNavigation() {
    const isLoggedIn = !!Storage.getCurrentUser();
    const nav = document.querySelector('.nav');
    if (!nav) return;
    nav.style.display = isLoggedIn ? 'flex' : 'none';

    if (!isLoggedIn) return;

    const navItems = [
      { page: 'dashboard', icon: 'home', label: 'Início' },
      { page: 'transactions', icon: 'list', label: 'Mov.' },
      { page: 'fixed-expenses', icon: 'calendar', label: 'Fixas' },
      { page: 'goals', icon: 'target', label: 'Metas' },
      { page: 'reports', icon: 'bar-chart', label: 'Rel.' }
    ];

    nav.innerHTML = navItems.map(item => `
      <div class="nav-item ${this.currentPage === item.page ? 'active' : ''}" data-page="${item.page}" role="button" tabindex="0" aria-label="${item.label}">
        ${this.getNavIcon(item.icon)}
        <span>${item.label}</span>
      </div>
    `).join('');
  },

  getNavIcon(name) {
    const icons = {
      home: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>',
      list: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>',
      calendar: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>',
      target: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg>',
      'bar-chart': '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>',
      settings: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
      logout: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>',
      share: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>'
    };
    return icons[name] || icons.home;
  },

  renderDeviceInfo() {
    const info = Utils.getDeviceInfo();
    Storage.logActivity('session', 'app', 'view_page', this.currentPage);
  },

  showToast(message, type = 'info', duration = 3000) {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;

    const icons = {
      success: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>',
      error: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>',
      warning: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',
      info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>'
    };

    toast.innerHTML = `
      ${icons[type] || icons.info}
      <span class="toast-message">${message}</span>
      <span class="toast-close" onclick="this.parentElement.remove()">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
      </span>
    `;

    container.appendChild(toast);

    setTimeout(() => {
      toast.classList.add('removing');
      setTimeout(() => toast.remove(), 300);
    }, duration);
  },

  showConfirm(title, message, onConfirm, onCancel) {
    const modal = document.getElementById('modal-overlay');
    const body = document.getElementById('modal-body');
    const modalTitle = document.getElementById('modal-title');
    const footer = document.getElementById('modal-footer');

    modalTitle.textContent = title;
    body.innerHTML = `<p>${message}</p>`;
    footer.innerHTML = `
      <button class="btn btn-secondary" onclick="Modal.close()">Cancelar</button>
      <button class="btn btn-danger" id="btn-confirm">Confirmar</button>
    `;

    Modal.open();
    document.getElementById('btn-confirm').addEventListener('click', () => {
      Modal.close();
      if (onConfirm) onConfirm();
    });
  }
};

const Theme = {
  init() {
    const settings = Storage.getSettings();
    const savedTheme = settings.theme || 'light';
    document.documentElement.setAttribute('data-theme', savedTheme);
  },

  apply() {
    const settings = Storage.getSettings();
    document.documentElement.setAttribute('data-theme', settings.theme || 'light');
    this.updateIcon();
  },

  toggle() {
    const current = document.documentElement.getAttribute('data-theme') || 'light';
    const next = current === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    const settings = Storage.getSettings();
    settings.theme = next;
    Storage.saveSettings(settings);
    this.updateIcon();
  },

  updateIcon() {
    const icon = document.getElementById('theme-icon');
    if (!icon) return;
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    icon.innerHTML = isDark ?
      '<circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>' :
      '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>';
  }
};

const Modal = {
  open() {
    document.getElementById('modal-overlay').classList.add('open');
    document.body.style.overflow = 'hidden';
  },

  close() {
    document.getElementById('modal-overlay').classList.remove('open');
    document.body.style.overflow = '';
  }
};

const FixedExpenses = {
  render() {
    const container = document.getElementById('fixed-expenses-content');
    const expenses = Storage.getFixedExpenses();
    const categories = Storage.getCategories();

    container.innerHTML = `
      <div class="mb-lg">
        <div class="flex items-center justify-between mb-md">
          <div>
            <h1 class="text-xl font-bold">Contas Fixas</h1>
            <p class="text-secondary text-sm">Gerencie suas despesas recorrentes</p>
          </div>
          <button class="btn btn-primary btn-sm" onclick="FixedExpenses.showAddModal()">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            Nova
          </button>
        </div>
      </div>

      <div id="fixed-expenses-list">
        ${expenses.length > 0 ? expenses.map(fe => {
          const cat = categories.find(c => c.id === fe.categoryId);
          return `
            <div class="fixed-expense-card mb-sm" onclick="FixedExpenses.showDetail('${fe.id}')" role="button" tabindex="0">
              <div class="fe-icon" style="background:${cat?.color || '#636E72'}15">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="${cat?.color || '#636E72'}" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
              </div>
              <div class="fe-info">
                <div class="fe-name">${Utils.sanitizeHTML(fe.name)}</div>
                <div class="fe-category">${cat?.name || 'Sem categoria'} • Vence dia ${fe.dueDay}</div>
              </div>
              <div class="text-right">
                <div class="fe-value">${Utils.formatCurrency(fe.value)}</div>
                <span class="badge ${fe.status === 'paid' ? 'badge-success' : fe.status === 'pending' ? 'badge-warning' : 'badge-danger'} fe-status">
                  ${fe.status === 'paid' ? 'Paga' : fe.status === 'pending' ? 'Pendente' : 'Atrasada'}
                </span>
              </div>
            </div>
          `;
        }).join('') : `
          <div class="empty-state">
            <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
            <h3>Nenhuma conta fixa</h3>
            <p>Cadastre contas como aluguel, internet e assinaturas.</p>
            <button class="btn btn-primary mt-md" onclick="FixedExpenses.showAddModal()">Adicionar conta fixa</button>
          </div>
        `}
      </div>
    `;
  },

  showAddModal() {
    const categories = Storage.getCategories().filter(c => c.type === 'expense');
    const modal = document.getElementById('modal-overlay');
    const body = document.getElementById('modal-body');
    const title = document.getElementById('modal-title');

    title.textContent = 'Nova Conta Fixa';

    body.innerHTML = `
      <form id="fixed-expense-form" onsubmit="FixedExpenses.handleSave(event)">
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Nome</label>
            <input class="form-input" type="text" id="fe-name" placeholder="Ex: Internet, Aluguel..." required>
          </div>
          <div class="form-group">
            <label class="form-label">Valor</label>
            <input class="form-input" type="number" id="fe-value" step="0.01" min="0" placeholder="0,00" required>
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Categoria</label>
            <select class="form-select" id="fe-category" required>
              ${categories.map(c => `<option value="${c.id}">${c.name}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Dia de Vencimento</label>
            <input class="form-input" type="number" id="fe-due-day" min="1" max="31" value="1" required>
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">Situação</label>
          <select class="form-select" id="fe-status">
            <option value="pending">Pendente</option>
            <option value="paid">Pago</option>
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Observações</label>
          <textarea class="form-textarea" id="fe-observation" placeholder="Observações opcionais..." rows="2"></textarea>
        </div>
        <input type="hidden" id="fe-id" value="">
        <div class="form-actions">
          <button type="button" class="btn btn-secondary" onclick="Modal.close()">Cancelar</button>
          <button type="submit" class="btn btn-primary">Salvar</button>
        </div>
      </form>
    `;

    Modal.open();
  },

  async handleSave(e) {
    e.preventDefault();
    const id = document.getElementById('fe-id').value || Utils.generateId();
    const user = Storage.getCurrentUser();

    const expense = {
      id,
      name: document.getElementById('fe-name').value.trim(),
      value: parseFloat(document.getElementById('fe-value').value) || 0,
      categoryId: document.getElementById('fe-category').value,
      dueDay: parseInt(document.getElementById('fe-due-day').value) || 1,
      status: document.getElementById('fe-status').value,
      observation: document.getElementById('fe-observation').value.trim(),
      userId: user?.id || '',
      userName: user?.name || 'Usuário'
    };

    if (!expense.name || expense.value <= 0) {
      App.showToast('Preencha todos os campos obrigatórios.', 'error');
      return;
    }

    await Storage.saveFixedExpense(expense);
    Modal.close();
    this.render();
    App.showToast('Conta fixa salva com sucesso!', 'success');
  },

  showDetail(id) {
    const fe = Storage.getFixedExpenses().find(e => e.id === id);
    if (!fe) return;
    const cat = Storage.getCategories().find(c => c.id === fe.categoryId);

    const modal = document.getElementById('modal-overlay');
    const body = document.getElementById('modal-body');
    const title = document.getElementById('modal-title');
    title.textContent = fe.name;

    body.innerHTML = `
      <div class="flex flex-col gap-md">
        <div class="flex items-center gap-md">
          <div style="width:56px;height:56px;border-radius:var(--border-radius-md);background:${cat?.color || '#636E72'}15;display:flex;align-items:center;justify-content:center">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="${cat?.color || '#636E72'}" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
          </div>
          <div>
            <h3 style="font-size:1.3rem;font-weight:700">${Utils.sanitizeHTML(fe.name)}</h3>
            <span class="badge ${fe.status === 'paid' ? 'badge-success' : fe.status === 'pending' ? 'badge-warning' : 'badge-danger'}">${fe.status === 'paid' ? 'Paga' : fe.status === 'pending' ? 'Pendente' : 'Atrasada'}</span>
          </div>
        </div>

        <div style="padding:var(--spacing-md);background:var(--bg-secondary);border-radius:var(--border-radius-sm)">
          <p style="font-size:2rem;font-weight:800;color:var(--danger)">${Utils.formatCurrency(fe.value)}</p>
        </div>

        <div class="grid grid-2" style="gap:var(--spacing-sm)">
          <div><span class="text-secondary text-xs">Categoria</span><p class="font-semibold">${cat?.name || 'Sem categoria'}</p></div>
          <div><span class="text-secondary text-xs">Vencimento</span><p class="font-semibold">Dia ${fe.dueDay}</p></div>
          <div><span class="text-secondary text-xs">Usuário</span><p class="font-semibold">${fe.userName || '---'}</p></div>
        </div>

        ${fe.observation ? `<div><span class="text-secondary text-xs">Observações</span><p>${Utils.sanitizeHTML(fe.observation)}</p></div>` : ''}

        <div class="flex gap-sm">
          <button class="btn btn-primary flex-1" onclick="FixedExpenses.showEditModal('${fe.id}')">Editar</button>
          <button class="btn btn-danger flex-1" onclick="FixedExpenses.confirmDelete('${fe.id}')">Excluir</button>
        </div>
      </div>
    `;

    Modal.open();
  },

  showEditModal(id) {
    const fe = Storage.getFixedExpenses().find(e => e.id === id);
    if (!fe) return;
    this.showAddModal();
    document.getElementById('modal-title').textContent = 'Editar Conta Fixa';
    document.getElementById('fe-id').value = fe.id;
    document.getElementById('fe-name').value = fe.name;
    document.getElementById('fe-value').value = fe.value;
    document.getElementById('fe-category').value = fe.categoryId;
    document.getElementById('fe-due-day').value = fe.dueDay;
    document.getElementById('fe-status').value = fe.status;
    document.getElementById('fe-observation').value = fe.observation || '';
  },

  confirmDelete(id) {
    App.showConfirm('Excluir conta fixa', 'Tem certeza que deseja excluir esta conta fixa?', () => {
      Storage.deleteFixedExpense(id);
      Modal.close();
      this.render();
      App.showToast('Conta fixa excluída.', 'success');
    });
  }
};

const Goals = {
  render() {
    const container = document.getElementById('goals-content');
    const goals = Storage.getGoals();

    container.innerHTML = `
      <div class="mb-lg">
        <div class="flex items-center justify-between mb-md">
          <div>
            <h1 class="text-xl font-bold">Metas Financeiras</h1>
            <p class="text-secondary text-sm">Acompanhe suas metas e objetivos</p>
          </div>
          <button class="btn btn-primary btn-sm" onclick="Goals.showAddModal()">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            Nova
          </button>
        </div>
      </div>

      <div class="goals-grid">
        ${goals.length > 0 ? goals.map(g => this.renderGoalCard(g)).join('') : `
          <div class="empty-state" style="grid-column:1/-1">
            <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg>
            <h3>Nenhuma meta cadastrada</h3>
            <p>Defina metas financeiras para alcançar seus objetivos.</p>
            <button class="btn btn-primary mt-md" onclick="Goals.showAddModal()">Criar meta</button>
          </div>
        `}
      </div>
    `;
  },

  showAddModal() {
    const modal = document.getElementById('modal-overlay');
    const body = document.getElementById('modal-body');
    const title = document.getElementById('modal-title');

    title.textContent = 'Nova Meta';

    body.innerHTML = `
      <form id="goal-form" onsubmit="Goals.handleSave(event)">
        <div class="form-group">
          <label class="form-label">Nome da Meta</label>
          <input class="form-input" type="text" id="goal-name" placeholder="Ex: Viagem, Carro, Reserva..." required>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Valor Objetivo</label>
            <input class="form-input" type="number" id="goal-target" step="0.01" min="0" placeholder="Valor total" required>
          </div>
          <div class="form-group">
            <label class="form-label">Valor Atual</label>
            <input class="form-input" type="number" id="goal-current" step="0.01" min="0" value="0" placeholder="Valor atual">
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">Data Limite</label>
          <input class="form-input" type="date" id="goal-deadline">
        </div>
        <div class="form-group">
          <label class="form-label">Descrição</label>
          <textarea class="form-textarea" id="goal-description" placeholder="Descreva sua meta..." rows="3"></textarea>
        </div>
        <input type="hidden" id="goal-id" value="">
        <div class="form-actions">
          <button type="button" class="btn btn-secondary" onclick="Modal.close()">Cancelar</button>
          <button type="submit" class="btn btn-primary">Salvar</button>
        </div>
      </form>
    `;

    Modal.open();
  },

  async handleSave(e) {
    e.preventDefault();
    const id = document.getElementById('goal-id').value || Utils.generateId();
    const user = Storage.getCurrentUser();

    const goal = {
      id,
      name: document.getElementById('goal-name').value.trim(),
      targetValue: parseFloat(document.getElementById('goal-target').value) || 0,
      currentValue: parseFloat(document.getElementById('goal-current').value) || 0,
      deadline: document.getElementById('goal-deadline').value || '',
      description: document.getElementById('goal-description').value.trim(),
      userId: user?.id || '',
      userName: user?.name || 'Usuário'
    };

    if (!goal.name || goal.targetValue <= 0) {
      App.showToast('Preencha todos os campos obrigatórios.', 'error');
      return;
    }

    await Storage.saveGoal(goal);
    Modal.close();
    this.render();
    App.showToast('Meta salva com sucesso!', 'success');
  },

  renderGoalCard(goal) {
    const progress = Utils.calculateProgress(goal.currentValue, goal.targetValue);
    return `
      <div class="goal-card" onclick="Goals.showDetail('${goal.id}')" style="cursor:pointer" role="button" tabindex="0">
        <div class="goal-header">
          <div class="flex items-center gap-sm">
            <div style="width:8px;height:8px;border-radius:50%;background:${progress >= 100 ? 'var(--success)' : 'var(--primary)'}"></div>
            <span class="goal-title">${Utils.sanitizeHTML(goal.name)}</span>
          </div>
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

  showDetail(id) {
    const goal = Storage.getGoals().find(g => g.id === id);
    if (!goal) return;
    const progress = Utils.calculateProgress(goal.currentValue, goal.targetValue);

    const modal = document.getElementById('modal-overlay');
    const body = document.getElementById('modal-body');
    const title = document.getElementById('modal-title');
    title.textContent = goal.name;

    body.innerHTML = `
      <div class="flex flex-col gap-md">
        <div class="flex items-center gap-md">
          <div style="width:56px;height:56px;border-radius:var(--border-radius-md);background:${progress >= 100 ? 'rgba(0,184,148,0.1)' : 'rgba(108,92,231,0.1)'};display:flex;align-items:center;justify-content:center">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="${progress >= 100 ? '#00B894' : '#6C5CE7'}" stroke-width="2"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg>
          </div>
          <div>
            <h3 style="font-size:1.3rem;font-weight:700">${Utils.sanitizeHTML(goal.name)}</h3>
            <span class="badge ${progress >= 100 ? 'badge-success' : 'badge-primary'}">${progress >= 100 ? 'Concluída' : 'Em andamento'}</span>
          </div>
        </div>

        <div style="padding:var(--spacing-md);background:var(--bg-secondary);border-radius:var(--border-radius-sm)">
          <div class="flex items-center justify-between mb-sm">
            <span class="text-secondary text-sm">Progresso</span>
            <span class="font-bold">${progress}%</span>
          </div>
          <div style="height:12px;background:var(--bg-tertiary);border-radius:6px;overflow:hidden">
            <div style="height:100%;width:${progress}%;border-radius:6px;background:linear-gradient(90deg,var(--primary),var(--secondary));transition:width var(--transition-slow)"></div>
          </div>
        </div>

        <div class="grid grid-2" style="gap:var(--spacing-sm)">
          <div><span class="text-secondary text-xs">Valor atual</span><p class="font-bold text-lg">${Utils.formatCurrency(goal.currentValue)}</p></div>
          <div><span class="text-secondary text-xs">Meta</span><p class="font-bold text-lg">${Utils.formatCurrency(goal.targetValue)}</p></div>
          <div><span class="text-secondary text-xs">Faltam</span><p class="font-semibold">${Utils.formatCurrency(Math.max(0, goal.targetValue - goal.currentValue))}</p></div>
          <div><span class="text-secondary text-xs">Data limite</span><p class="font-semibold">${goal.deadline ? Utils.formatDate(goal.deadline) : '---'}</p></div>
        </div>

        ${goal.description ? `<div><span class="text-secondary text-xs">Descrição</span><p>${Utils.sanitizeHTML(goal.description)}</p></div>` : ''}

        <div class="flex gap-sm">
          <button class="btn btn-primary flex-1" onclick="Goals.showEditModal('${goal.id}')">Editar</button>
          <button class="btn btn-danger flex-1" onclick="Goals.confirmDelete('${goal.id}')">Excluir</button>
        </div>
      </div>
    `;

    Modal.open();
  },

  showEditModal(id) {
    const goal = Storage.getGoals().find(g => g.id === id);
    if (!goal) return;

    this.showAddModal();
    document.getElementById('modal-title').textContent = 'Editar Meta';
    document.getElementById('goal-id').value = goal.id;
    document.getElementById('goal-name').value = goal.name;
    document.getElementById('goal-target').value = goal.targetValue;
    document.getElementById('goal-current').value = goal.currentValue;
    document.getElementById('goal-deadline').value = goal.deadline || '';
    document.getElementById('goal-description').value = goal.description || '';
  },

  confirmDelete(id) {
    App.showConfirm('Excluir meta', 'Tem certeza que deseja excluir esta meta?', () => {
      Storage.deleteGoal(id);
      Modal.close();
      this.render();
      App.showToast('Meta excluída.', 'success');
    });
  }
};

const Categories = {
  render() {
    const container = document.getElementById('categories-content');
    const categories = Storage.getCategories();

    container.innerHTML = `
      <div class="mb-lg">
        <div class="flex items-center justify-between mb-md">
          <div>
            <h1 class="text-xl font-bold">Categorias</h1>
            <p class="text-secondary text-sm">Gerencie suas categorias financeiras</p>
          </div>
          <button class="btn btn-primary btn-sm" onclick="Categories.showAddModal()">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            Nova
          </button>
        </div>
      </div>

      <div class="mb-lg">
        <h3 class="card-title mb-sm" style="color:var(--success)">Receitas</h3>
        ${categories.filter(c => c.type === 'income').map(c => this.renderCategoryCard(c)).join('')}
        ${categories.filter(c => c.type === 'income').length === 0 ? '<p class="text-secondary text-sm">Nenhuma categoria de receita</p>' : ''}
      </div>

      <div>
        <h3 class="card-title mb-sm" style="color:var(--danger)">Despesas</h3>
        ${categories.filter(c => c.type === 'expense').map(c => this.renderCategoryCard(c)).join('')}
        ${categories.filter(c => c.type === 'expense').length === 0 ? '<p class="text-secondary text-sm">Nenhuma categoria de despesa</p>' : ''}
      </div>
    `;
  },

  renderCategoryCard(cat) {
    return `
      <div class="category-card" onclick="Categories.showEditModal('${cat.id}')">
        <div class="category-icon" style="background:${cat.color}20">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="${cat.color}" stroke-width="2"><circle cx="12" cy="12" r="10"/></svg>
        </div>
        <div class="category-info">
          <div class="category-name">${cat.name}</div>
          <div class="category-type">${cat.type === 'income' ? 'Receita' : 'Despesa'}</div>
        </div>
        <div style="width:24px;height:24px;border-radius:50%;background:${cat.color}"></div>
      </div>
    `;
  },

  showAddModal() {
    this.showEditModal(null);
  },

  showEditModal(id) {
    const cat = id ? Storage.getCategories().find(c => c.id === id) : null;
    const modal = document.getElementById('modal-overlay');
    const body = document.getElementById('modal-body');
    const title = document.getElementById('modal-title');

    title.textContent = cat ? 'Editar Categoria' : 'Nova Categoria';

    body.innerHTML = `
      <form id="category-form" onsubmit="Categories.handleSave(event)">
        <div class="form-group">
          <label class="form-label">Nome</label>
          <input class="form-input" type="text" id="cat-name" value="${cat ? Utils.sanitizeHTML(cat.name) : ''}" placeholder="Nome da categoria" required>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Tipo</label>
            <select class="form-select" id="cat-type" required>
              <option value="income" ${cat?.type === 'income' ? 'selected' : ''}>Receita</option>
              <option value="expense" ${cat?.type === 'expense' ? 'selected' : ''}>Despesa</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Cor</label>
            <input class="form-input" type="color" id="cat-color" value="${cat?.color || '#6C5CE7'}">
          </div>
        </div>
        <input type="hidden" id="cat-id" value="${cat?.id || ''}">
        <div class="form-actions">
          <button type="button" class="btn btn-secondary" onclick="Modal.close()">Cancelar</button>
          <button type="submit" class="btn btn-primary">${cat ? 'Atualizar' : 'Criar'}</button>
        </div>
      </form>
    `;

    Modal.open();
  },

  async handleSave(e) {
    e.preventDefault();
    const id = document.getElementById('cat-id').value || Utils.generateId();
    const user = Storage.getCurrentUser();
    const category = {
      id,
      name: document.getElementById('cat-name').value.trim(),
      type: document.getElementById('cat-type').value,
      color: document.getElementById('cat-color').value,
      icon: 'circle',
      userId: user?.id || ''
    };

    if (!category.name) {
      App.showToast('Informe o nome da categoria.', 'error');
      return;
    }

    await Storage.saveCategory(category);
    Modal.close();
    this.render();
    App.showToast('Categoria salva com sucesso!', 'success');
  }
};

const History = {
  render() {
    const container = document.getElementById('history-content');
    const transactions = Storage.getTransactions();
    const categories = Storage.getCategories();

    const grouped = Utils.groupBy(transactions, 'date');
    const sortedDates = Object.keys(grouped).sort((a, b) => new Date(b) - new Date(a));

    container.innerHTML = `
      <div class="mb-lg">
        <div class="flex items-center justify-between mb-md">
          <div>
            <h1 class="text-xl font-bold">Histórico</h1>
            <p class="text-secondary text-sm">Todo o registro de movimentações</p>
          </div>
        </div>

        <div class="flex gap-sm mb-md">
          <div class="flex-1" style="position:relative">
            <svg style="position:absolute;left:12px;top:50%;transform:translateY(-50%);color:var(--text-tertiary)" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
            <input class="form-input" style="padding-left:36px" type="text" id="history-search" placeholder="Pesquisar no histórico..." oninput="History.handleSearch(this.value)">
          </div>
        </div>
      </div>

      <div id="history-list">
        ${sortedDates.length > 0 ? sortedDates.map(date => `
          <div class="mb-md">
            <div class="flex items-center justify-between mb-sm">
              <span class="font-semibold">${Utils.formatDate(date, 'long')}</span>
              <span class="text-secondary text-xs">${grouped[date].length} registro(s)</span>
            </div>
            ${grouped[date].map(t => {
              const cat = categories.find(c => c.id === t.categoryId);
              return `
                <div class="transaction-row card mb-sm" style="cursor:pointer" onclick="Transactions.showDetail('${t.id}')">
                  <div class="flex items-center gap-md">
                    <div style="width:36px;height:36px;border-radius:50%;background:${cat?.color || '#636E72'}15;display:flex;align-items:center;justify-content:center;flex-shrink:0">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="${cat?.color || '#636E72'}" stroke-width="2">
                        ${t.type === 'income' ? '<polyline points="23 18 13.5 8.5 8.5 13.5 1 6"/><polyline points="17 18 23 18 23 12"/>' : '<polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/>'}
                      </svg>
                    </div>
                    <div class="flex-1">
                      <p class="font-semibold text-sm">${Utils.sanitizeHTML(t.name)}</p>
                      <p class="text-secondary text-xs">${cat?.name || '---'} • ${t.time || '---'}</p>
                    </div>
                    <span class="font-semibold text-sm ${t.type === 'income' ? 'text-success' : 'text-danger'}">
                      ${t.type === 'income' ? '+' : '-'} ${Utils.formatCurrency(t.value)}
                    </span>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        `).join('') : `
          <div class="empty-state">
            <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
            <h3>Nenhum registro no histórico</h3>
            <p>Suas movimentações aparecerão aqui.</p>
          </div>
        `}
      </div>
    `;
  },

  handleSearch: Utils.debounce(function (value) {
    const q = value.toLowerCase();
    const cards = document.querySelectorAll('#history-list .transaction-row');
    cards.forEach(card => {
      const text = card.textContent.toLowerCase();
      card.style.display = text.includes(q) ? 'block' : 'none';
    });
  }, 300)
};

const Shared = {
  render() {
    const container = document.getElementById('shared-content');
    const user = Storage.getCurrentUser();
    const accounts = Storage.getSharedAccounts().filter(
      a => a.ownerId === user?.id || a.sharedWithId === user?.id
    );

    container.innerHTML = `
      <div class="mb-lg">
        <div class="flex items-center justify-between mb-md">
          <div>
            <h1 class="text-xl font-bold">Compartilhamento</h1>
            <p class="text-secondary text-sm">Compartilhe sua conta com outras pessoas</p>
          </div>
        </div>

        <div class="card mb-lg">
          <h3 class="font-semibold mb-md">Convidar Pessoa</h3>
          <form id="share-form" onsubmit="Shared.handleInvite(event)">
            <div class="flex gap-sm">
              <input class="form-input flex-1" type="email" id="share-email" placeholder="E-mail da pessoa" required>
              <button type="submit" class="btn btn-primary">Convidar</button>
            </div>
          </form>
        </div>

        <h3 class="font-semibold mb-md">Pessoas com Acesso</h3>
        <div id="shared-list">
          ${accounts.length > 0 ? accounts.map(a => {
            const isOwner = a.ownerId === user?.id;
            const otherEmail = isOwner ? a.sharedWithEmail : a.ownerEmail;
            return `
              <div class="card mb-sm flex items-center justify-between">
                <div class="flex items-center gap-md">
                  <div style="width:40px;height:40px;border-radius:50%;background:var(--primary);display:flex;align-items:center;justify-content:center;color:white;font-weight:700">
                    ${(otherEmail || '?')[0].toUpperCase()}
                  </div>
                  <div>
                    <p class="font-semibold text-sm">${otherEmail || '---'}</p>
                    <p class="text-secondary text-xs">${a.status === 'active' ? 'Ativo' : a.status === 'pending' ? 'Pendente' : 'Inativo'} • ${isOwner ? 'Você é o proprietário' : 'Convidado'}</p>
                  </div>
                </div>
                ${isOwner ? `
                  <button class="btn btn-danger btn-sm" onclick="Shared.removeAccess('${a.id}')">Remover</button>
                ` : ''}
              </div>
            `;
          }).join('') : `
            <div class="empty-state">
              <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
              <h3>Nenhum compartilhamento</h3>
              <p>Convide outras pessoas para gerenciar suas finanças juntos.</p>
            </div>
          `}
        </div>
      </div>
    `;
  },

  handleInvite(e) {
    e.preventDefault();
    const user = Storage.getCurrentUser();
    const email = document.getElementById('share-email').value.trim();

    if (!email || !Utils.isValidEmail(email)) {
      App.showToast('Informe um e-mail válido.', 'error');
      return;
    }

    if (email === user?.email) {
      App.showToast('Você não pode compartilhar com você mesmo.', 'error');
      return;
    }

    const exists = Storage.getSharedAccounts().some(
      a => a.sharedWithEmail === email && a.ownerId === user?.id
    );

    if (exists) {
      App.showToast('Esta pessoa já tem acesso à sua conta.', 'warning');
      return;
    }

    const account = {
      id: Utils.generateId(),
      ownerId: user?.id || '',
      ownerEmail: user?.email || '',
      sharedWithEmail: email,
      sharedWithId: '',
      status: 'pending',
      invitedAt: Utils.nowISO(),
      acceptedAt: null
    };

    Storage.saveSharedAccount(account);
    document.getElementById('share-email').value = '';
    this.render();
    App.showToast(`Convite enviado para ${email}!`, 'success');
  },

  removeAccess(id) {
    App.showConfirm('Remover acesso', 'Tem certeza que deseja remover o acesso compartilhado?', () => {
      Storage.removeSharedAccount(id);
      this.render();
      App.showToast('Acesso removido.', 'success');
    });
  }
};

const Settings = {
  render() {
    const container = document.getElementById('settings-content');
    const user = Storage.getCurrentUser();
    const settings = Storage.getSettings();
    const logs = Storage.getActivityLogs().slice(-20).reverse();

    container.innerHTML = `
      <div class="mb-lg">
        <div class="flex items-center justify-between mb-md">
          <div>
            <h1 class="text-xl font-bold">Configurações</h1>
            <p class="text-secondary text-sm">Gerencie suas preferências</p>
          </div>
        </div>

        <div class="card mb-lg">
          <h3 class="card-title mb-md">Perfil</h3>
          <div class="flex items-center gap-md mb-md">
            <div style="width:56px;height:56px;border-radius:50%;background:var(--primary);display:flex;align-items:center;justify-content:center;color:white;font-size:1.5rem;font-weight:700">
              ${(user?.name || user?.email || 'U')[0].toUpperCase()}
            </div>
            <div>
              <p class="font-semibold">${Utils.sanitizeHTML(user?.name || '')}</p>
              <p class="text-secondary text-sm">${user?.email || ''}</p>
            </div>
          </div>
          <div class="flex flex-col gap-sm">
            <div class="flex justify-between"><span class="text-secondary">Membro desde</span><span>${user?.createdAt ? Utils.formatDate(user.createdAt, 'long') : '---'}</span></div>
            <div class="flex justify-between"><span class="text-secondary">Último acesso</span><span>${user?.lastAccess ? Utils.formatDateTime(user.lastAccess) : '---'}</span></div>
          </div>
        </div>

        <div class="card mb-lg">
          <h3 class="card-title mb-md">Aparência</h3>
          <div class="flex items-center justify-between">
            <span class="font-semibold">Modo escuro</span>
            <label class="form-checkbox" style="margin:0">
              <input type="checkbox" ${document.documentElement.getAttribute('data-theme') === 'dark' ? 'checked' : ''} onchange="Theme.toggle()">
            </label>
          </div>
        </div>

        <div class="card mb-lg">
          <h3 class="card-title mb-md">Supabase</h3>
          <p class="text-secondary text-sm mb-sm">Configure a integração com Supabase para sincronizar seus dados na nuvem.</p>
          <form id="supabase-config-form" onsubmit="Settings.saveSupabaseConfig(event)">
            <div class="form-group">
              <label class="form-label">URL do Projeto</label>
              <input class="form-input" type="url" id="supabase-url" value="${settings.supabaseUrl || ''}" placeholder="https://seuprojeto.supabase.co">
            </div>
            <div class="form-group">
              <label class="form-label">Chave Anônima (ANON)</label>
              <input class="form-input" type="text" id="supabase-key" value="${settings.supabaseAnonKey || ''}" placeholder="Sua chave anônima">
            </div>
            <button type="submit" class="btn btn-primary btn-sm">Salvar configuração</button>
          </form>
        </div>

        <div class="card mb-lg">
          <div class="card-header">
            <h3 class="card-title">Atividades Recentes</h3>
          </div>
          <div style="max-height:300px;overflow-y:auto">
            ${logs.length > 0 ? logs.map(log => `
              <div class="flex items-center gap-sm py-sm" style="border-bottom:1px solid var(--border-color);font-size:var(--font-size-xs)">
                <div style="width:24px;height:24px;border-radius:50%;background:var(--bg-tertiary);display:flex;align-items:center;justify-content:center;flex-shrink:0">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                </div>
                <div class="flex-1">
                  <span class="font-medium">${log.action} ${log.entity}</span>
                  <span class="text-secondary">• ${log.userName}</span>
                </div>
                <span class="text-secondary">${Utils.formatDateTime(log.timestamp)}</span>
              </div>
            `).join('') : '<p class="text-secondary text-sm">Nenhuma atividade registrada.</p>'}
          </div>
        </div>

        <div class="card mb-lg">
          <h3 class="card-title mb-md">Sobre</h3>
          <p class="text-secondary text-sm mb-sm">FinControl v1.0.0</p>
          <p class="text-secondary text-sm mb-sm">Sistema de Controle Financeiro Pessoal</p>
          <p class="text-secondary text-sm">Desenvolvido com HTML5, CSS3 e JavaScript puro.</p>
        </div>

        <div class="card mb-lg" style="border-color:var(--danger)">
          <h3 class="card-title mb-md" style="color:var(--danger)">Zona de Perigo</h3>
          <p class="text-secondary text-sm mb-md">Redefinir todos os dados do sistema. Esta ação não pode ser desfeita.</p>
          <button class="btn btn-danger btn-block" onclick="Settings.resetAllData()">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/></svg>
            Redefinir todos os dados
          </button>
        </div>

        <button class="btn btn-danger btn-block" onclick="Auth.logout()">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
          Sair da conta
        </button>
      </div>
    `;
  },

  resetAllData() {
    App.showConfirm(
      'Redefinir todos os dados',
      'Tem certeza? Todos os seus dados financeiros (movimentações, metas, contas fixas, categorias, histórico) serão permanentemente excluídos.',
      () => {
        Storage.set('transactions', []);
        Storage.set('fixed_expenses', []);
        Storage.set('goals', []);
        Storage.set('categories', Storage.getDefaultCategories());
        Storage.set('activity_logs', []);
        Storage.set('notifications', []);
        Storage.set('reports', []);
        App.showToast('Todos os dados foram redefinidos.', 'success');
        if (App.currentPage === 'settings') Settings.render();
        else App.navigate('settings');
        Dashboard.currentMonthNow();
      }
    );
  },

  saveSupabaseConfig(e) {
    e.preventDefault();
    const url = document.getElementById('supabase-url').value.trim();
    const key = document.getElementById('supabase-key').value.trim();
    const settings = Storage.getSettings();

    settings.supabaseUrl = url;
    settings.supabaseAnonKey = key;
    Storage.saveSettings(settings);

    if (url && key) {
      SupabaseService.init(url, key);
      App.showToast('Configuração do Supabase salva!', 'success');
    } else {
      App.showToast('Informe a URL e a chave do Supabase.', 'warning');
    }
  }
};

document.addEventListener('DOMContentLoaded', () => App.init());

window.App = App;
window.Theme = Theme;
window.Modal = Modal;
window.FixedExpenses = FixedExpenses;
window.Goals = Goals;
window.Categories = Categories;
window.History = History;
window.Shared = Shared;
window.Settings = Settings;
