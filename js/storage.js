const Storage = {
  prefix: 'fincontrol_',

  useSupabase() {
    return SupabaseService.isReady() && SupabaseService.isAuthenticated();
  },

  async init() {
    const settings = this.get('settings');
    const url = settings?.supabaseUrl || APP_CONFIG?.supabaseUrl;
    const key = settings?.supabaseAnonKey || APP_CONFIG?.supabaseAnonKey;
    if (url && key) {
      await SupabaseService.init(url, key);
    }
    if (!localStorage.getItem(this.prefix + 'initialized')) {
      this.set('users', []);
      this.set('transactions', []);
      this.set('categories', this.getDefaultCategories());
      this.set('fixed_expenses', []);
      this.set('goals', []);
      this.set('settings', { theme: 'light', currency: 'BRL', language: 'pt-BR' });
      this.set('shared_accounts', []);
      this.set('activity_logs', []);
      this.set('notifications', []);
      this.set('initialized', true);
    }
  },

  getDefaultCategories() {
    return [
      { id: 'cat_1', name: 'Salário', icon: 'briefcase', color: '#00B894', type: 'income' },
      { id: 'cat_2', name: 'Freelance', icon: 'laptop', color: '#6C5CE7', type: 'income' },
      { id: 'cat_3', name: 'Investimentos', icon: 'trending-up', color: '#FDCB6E', type: 'income' },
      { id: 'cat_4', name: 'Presente', icon: 'gift', color: '#E17055', type: 'income' },
      { id: 'cat_5', name: 'Outros', icon: 'plus-circle', color: '#74B9FF', type: 'income' },
      { id: 'cat_6', name: 'Alimentação', icon: 'coffee', color: '#D63031', type: 'expense' },
      { id: 'cat_7', name: 'Transporte', icon: 'truck', color: '#E17055', type: 'expense' },
      { id: 'cat_8', name: 'Moradia', icon: 'home', color: '#6C5CE7', type: 'expense' },
      { id: 'cat_9', name: 'Saúde', icon: 'heart', color: '#FF7675', type: 'expense' },
      { id: 'cat_10', name: 'Educação', icon: 'book-open', color: '#74B9FF', type: 'expense' },
      { id: 'cat_11', name: 'Lazer', icon: 'gamepad', color: '#A29BFE', type: 'expense' },
      { id: 'cat_12', name: 'Assinaturas', icon: 'repeat', color: '#00CEC9', type: 'expense' },
      { id: 'cat_13', name: 'Compras', icon: 'shopping-bag', color: '#FDCB6E', type: 'expense' },
      { id: 'cat_14', name: 'Serviços', icon: 'tool', color: '#636E72', type: 'expense' },
      { id: 'cat_15', name: 'Outros', icon: 'more-horizontal', color: '#B2BEC3', type: 'expense' }
    ];
  },

  get(key) {
    try {
      const data = localStorage.getItem(this.prefix + key);
      return data ? JSON.parse(data) : null;
    } catch {
      return null;
    }
  },

  set(key, value) {
    try {
      localStorage.setItem(this.prefix + key, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  },

  remove(key) {
    localStorage.removeItem(this.prefix + key);
  },

  clear() {
    const keys = Object.keys(localStorage).filter(k => k.startsWith(this.prefix));
    keys.forEach(k => localStorage.removeItem(k));
  },

  getTransactions() {
    return this.get('transactions') || [];
  },

  async saveTransaction(transaction) {
    if (this.useSupabase()) {
      const supabaseData = {
        user_id: transaction.userId,
        type: transaction.type,
        name: transaction.name,
        description: transaction.description || '',
        value: transaction.value,
        category_id: transaction.categoryId,
        date: transaction.date,
        time: transaction.time || '00:00',
        payment_method: transaction.paymentMethod || '',
        status: transaction.status || 'paid',
        recurring: transaction.recurring || false,
        installments: transaction.installments || 1,
        installment_number: transaction.installmentNumber || 1,
        observation: transaction.observation || ''
      };
      const { data: existing } = await SupabaseService.getData('transactions', { id: transaction.id });
      if (existing && existing.length > 0) {
        const { error } = await SupabaseService.updateData('transactions', transaction.id, supabaseData);
        if (!error) this.logActivity('transaction', transaction.id, 'update');
      } else {
        const { data, error } = await SupabaseService.insertData('transactions', { id: transaction.id, ...supabaseData });
        if (!error && data) {
          transaction.id = data.id;
          this.logActivity('transaction', data.id, 'create');
        }
      }
    }

    const transactions = this.getTransactions();
    const existingIdx = transactions.findIndex(t => t.id === transaction.id);
    if (existingIdx >= 0) {
      transactions[existingIdx] = { ...transaction, updatedAt: Utils.nowISO() };
    } else {
      transaction.createdAt = transaction.createdAt || Utils.nowISO();
      transaction.updatedAt = Utils.nowISO();
      transactions.push(transaction);
    }
    this.set('transactions', transactions);
    this.logActivity('transaction', transaction.id, existingIdx >= 0 ? 'update' : 'create');
    return transaction;
  },

  async deleteTransaction(id) {
    if (this.useSupabase()) {
      await SupabaseService.deleteData('transactions', id);
      this.logActivity('transaction', id, 'delete');
    }
    let transactions = this.getTransactions();
    transactions = transactions.filter(t => t.id !== id);
    this.set('transactions', transactions);
    this.logActivity('transaction', id, 'delete');
  },

  getTransaction(id) {
    return this.getTransactions().find(t => t.id === id);
  },

  getFilteredTransactions(filters = {}) {
    let items = this.getTransactions();

    if (filters.type) {
      items = items.filter(t => t.type === filters.type);
    }
    if (filters.categoryId) {
      items = items.filter(t => t.categoryId === filters.categoryId);
    }
    if (filters.search) {
      const q = filters.search.toLowerCase();
      items = items.filter(t =>
        t.name.toLowerCase().includes(q) ||
        (t.description || '').toLowerCase().includes(q) ||
        (t.observation || '').toLowerCase().includes(q)
      );
    }
    if (filters.startDate) {
      items = items.filter(t => new Date(t.date) >= new Date(filters.startDate));
    }
    if (filters.endDate) {
      items = items.filter(t => new Date(t.date) <= new Date(filters.endDate));
    }
    if (filters.status) {
      items = items.filter(t => t.status === filters.status);
    }
    if (filters.userId) {
      items = items.filter(t => t.userId === filters.userId);
    }
    if (filters.recurring !== undefined) {
      items = items.filter(t => t.recurring === filters.recurring);
    }

    const sortField = filters.sortBy || 'date';
    const sortOrder = filters.sortOrder || 'desc';
    items = Utils.sortBy(items, sortField, sortOrder);

    return items;
  },

  getMonthTransactions(month, year) {
    const start = new Date(year, month, 1).toISOString().split('T')[0];
    const end = new Date(year, month + 1, 0).toISOString().split('T')[0];
    return this.getFilteredTransactions({ startDate: start, endDate: end });
  },

  getCategories() {
    return this.get('categories') || this.getDefaultCategories();
  },

  async saveCategory(category) {
    if (this.useSupabase()) {
      const supabaseData = {
        user_id: category.userId,
        name: category.name,
        icon: category.icon || 'circle',
        color: category.color || '#6C5CE7',
        type: category.type
      };
      const { data: existing } = await SupabaseService.getData('categories', { id: category.id });
      if (existing && existing.length > 0) {
        await SupabaseService.updateData('categories', category.id, supabaseData);
      } else {
        const { data, error } = await SupabaseService.insertData('categories', { id: category.id, ...supabaseData });
        if (!error && data) {
          category.id = data.id;
        }
      }
    }
    const categories = this.getCategories();
    const existing = categories.findIndex(c => c.id === category.id);
    if (existing >= 0) {
      categories[existing] = category;
    } else {
      categories.push(category);
    }
    this.set('categories', categories);
    return category;
  },

  async deleteCategory(id) {
    if (this.useSupabase()) {
      await SupabaseService.deleteData('categories', id);
    }
    let categories = this.getCategories();
    categories = categories.filter(c => c.id !== id);
    this.set('categories', categories);
  },

  getFixedExpenses() {
    return this.get('fixed_expenses') || [];
  },

  async saveFixedExpense(expense) {
    if (this.useSupabase()) {
      const supabaseData = {
        user_id: expense.userId,
        name: expense.name,
        value: expense.value,
        category_id: expense.categoryId,
        due_day: expense.dueDay,
        status: expense.status || 'pending',
        observation: expense.observation || ''
      };
      const { data: existing } = await SupabaseService.getData('fixed_expenses', { id: expense.id });
      if (existing && existing.length > 0) {
        await SupabaseService.updateData('fixed_expenses', expense.id, supabaseData);
      } else {
        const { data, error } = await SupabaseService.insertData('fixed_expenses', { id: expense.id, ...supabaseData });
        if (!error && data) {
          expense.id = data.id;
        }
      }
    }
    const expenses = this.getFixedExpenses();
    const existing = expenses.findIndex(e => e.id === expense.id);
    if (existing >= 0) {
      expenses[existing] = { ...expense, updatedAt: Utils.nowISO() };
    } else {
      expense.createdAt = expense.createdAt || Utils.nowISO();
      expense.updatedAt = Utils.nowISO();
      expenses.push(expense);
    }
    this.set('fixed_expenses', expenses);
    this.logActivity('fixed_expense', expense.id, existing >= 0 ? 'update' : 'create');
    return expense;
  },

  async deleteFixedExpense(id) {
    if (this.useSupabase()) {
      await SupabaseService.deleteData('fixed_expenses', id);
      this.logActivity('fixed_expense', id, 'delete');
    }
    let expenses = this.getFixedExpenses();
    expenses = expenses.filter(e => e.id !== id);
    this.set('fixed_expenses', expenses);
    this.logActivity('fixed_expense', id, 'delete');
  },

  getGoals() {
    return this.get('goals') || [];
  },

  async saveGoal(goal) {
    if (this.useSupabase()) {
      const supabaseData = {
        user_id: goal.userId,
        name: goal.name,
        target_value: goal.targetValue,
        current_value: goal.currentValue || 0,
        deadline: goal.deadline || null,
        description: goal.description || ''
      };
      const { data: existing } = await SupabaseService.getData('goals', { id: goal.id });
      if (existing && existing.length > 0) {
        await SupabaseService.updateData('goals', goal.id, supabaseData);
      } else {
        const { data, error } = await SupabaseService.insertData('goals', { id: goal.id, ...supabaseData });
        if (!error && data) {
          goal.id = data.id;
        }
      }
    }
    const goals = this.getGoals();
    const existing = goals.findIndex(g => g.id === goal.id);
    if (existing >= 0) {
      goals[existing] = { ...goal, updatedAt: Utils.nowISO() };
    } else {
      goal.createdAt = goal.createdAt || Utils.nowISO();
      goal.updatedAt = Utils.nowISO();
      goals.push(goal);
    }
    this.set('goals', goals);
    this.logActivity('goal', goal.id, existing >= 0 ? 'update' : 'create');
    return goal;
  },

  async deleteGoal(id) {
    if (this.useSupabase()) {
      await SupabaseService.deleteData('goals', id);
      this.logActivity('goal', id, 'delete');
    }
    let goals = this.getGoals();
    goals = goals.filter(g => g.id !== id);
    this.set('goals', goals);
    this.logActivity('goal', id, 'delete');
  },

  getUsers() {
    return this.get('users') || [];
  },

  getCurrentUser() {
    return this.get('currentUser');
  },

  setCurrentUser(user) {
    this.set('currentUser', user);
  },

  logout() {
    this.remove('currentUser');
  },

  saveUser(user) {
    const users = this.getUsers();
    const existing = users.findIndex(u => u.id === user.id);
    if (existing >= 0) {
      users[existing] = { ...user, updatedAt: Utils.nowISO() };
      this.set('users', users);
      this.setCurrentUser(users[existing]);
    } else {
      user.createdAt = Utils.nowISO();
      users.push(user);
      this.set('users', users);
    }
    return user;
  },

  async refreshFromSupabase() {
    if (!this.useSupabase()) return;
    const user = this.getCurrentUser();
    if (!user?.id) return;

    const { data: transactions } = await SupabaseService.getData('transactions', { user_id: user.id });
    if (transactions) {
      const mapped = transactions.map(t => ({
        id: t.id,
        type: t.type,
        name: t.name,
        value: t.value,
        categoryId: t.category_id,
        date: t.date,
        time: t.time || '00:00',
        paymentMethod: t.payment_method || '',
        description: t.description || '',
        observation: t.observation || '',
        status: t.status || 'paid',
        recurring: t.recurring || false,
        installments: t.installments || 1,
        installmentNumber: t.installment_number || 1,
        userId: t.user_id,
        createdAt: t.created_at,
        updatedAt: t.updated_at
      }));
      this.set('transactions', mapped);
    }

    const { data: categories } = await SupabaseService.getData('categories', { user_id: user.id });
    if (categories) {
      const mapped = categories.map(c => ({
        id: c.id,
        name: c.name,
        icon: c.icon || 'circle',
        color: c.color || '#6C5CE7',
        type: c.type,
        userId: c.user_id
      }));
      this.set('categories', mapped);
    }

    const { data: goals } = await SupabaseService.getData('goals', { user_id: user.id });
    if (goals) {
      const mapped = goals.map(g => ({
        id: g.id,
        name: g.name,
        targetValue: g.target_value,
        currentValue: g.current_value,
        deadline: g.deadline || '',
        description: g.description || '',
        userId: g.user_id
      }));
      this.set('goals', mapped);
    }

    const { data: fixedExpenses } = await SupabaseService.getData('fixed_expenses', { user_id: user.id });
    if (fixedExpenses) {
      const mapped = fixedExpenses.map(fe => ({
        id: fe.id,
        name: fe.name,
        value: fe.value,
        categoryId: fe.category_id,
        dueDay: fe.due_day,
        status: fe.status || 'pending',
        observation: fe.observation || '',
        userId: fe.user_id
      }));
      this.set('fixed_expenses', mapped);
    }
  },

  getSettings() {
    return this.get('settings') || { theme: 'light', currency: 'BRL', language: 'pt-BR' };
  },

  saveSettings(settings) {
    this.set('settings', settings);
  },

  getSharedAccounts() {
    return this.get('shared_accounts') || [];
  },

  saveSharedAccount(account) {
    const accounts = this.getSharedAccounts();
    const existing = accounts.findIndex(a => a.id === account.id);
    if (existing >= 0) {
      accounts[existing] = account;
    } else {
      accounts.push(account);
    }
    this.set('shared_accounts', accounts);
    this.logActivity('shared_account', account.id, existing >= 0 ? 'update' : 'create');
    return account;
  },

  removeSharedAccount(id) {
    let accounts = this.getSharedAccounts();
    accounts = accounts.filter(a => a.id !== id);
    this.set('shared_accounts', accounts);
    this.logActivity('shared_account', id, 'delete');
  },

  getActivityLogs() {
    return this.get('activity_logs') || [];
  },

  logActivity(entity, entityId, action, details = '') {
    const logs = this.getActivityLogs();
    const user = this.getCurrentUser();
    logs.push({
      id: Utils.generateId(),
      entity,
      entityId,
      action,
      details,
      userId: user?.id || 'system',
      userName: user?.name || 'Sistema',
      timestamp: Utils.nowISO(),
      device: Utils.getDeviceInfo()
    });
    this.set('activity_logs', logs);
  },

  getReports() {
    return this.get('reports') || [];
  },

  saveReport(report) {
    const reports = this.getReports();
    report.id = report.id || Utils.generateId();
    report.createdAt = Utils.nowISO();
    reports.push(report);
    this.set('reports', reports);
    return report;
  }
};

window.Storage = Storage;
