const SupabaseService = {
  initialized: false,
  client: null,
  currentUser: null,
  config: {
    url: '',
    anonKey: '',
    options: {
      auth: {
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: true
      }
    }
  },

  async init(url = '', anonKey = '') {
    if (url && anonKey) {
      this.config.url = url;
      this.config.anonKey = anonKey;
    }

    if (!this.config.url || !this.config.anonKey) {
      console.warn('Supabase: Credenciais não configuradas. Usando armazenamento local.');
      return false;
    }

    try {
      const { createClient } = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm');
      this.client = createClient(this.config.url, this.config.anonKey, this.config.options);
      this.initialized = true;
      return true;
    } catch (error) {
      console.error('Supabase: Erro ao inicializar:', error);
      return false;
    }
  },

  isReady() {
    return this.initialized && this.client;
  },

  isAuthenticated() {
    return !!(this.currentUser || Storage.getCurrentUser()?.supabase_user);
  },

  getClient() {
    return this.client;
  },

  async signUp(email, password, userData) {
    if (!this.isReady()) {
      const user = {
        id: Utils.generateId(),
        email,
        name: userData.name || email.split('@')[0],
        password: btoa(password),
        createdAt: Utils.nowISO(),
        updatedAt: Utils.nowISO(),
        lastAccess: Utils.nowISO(),
        settings: { theme: 'light', currency: 'BRL', language: 'pt-BR' }
      };
      Storage.saveUser(user);
      Storage.setCurrentUser(user);
      return { user, error: null };
    }

    try {
      const { data, error } = await this.client.auth.signUp({
        email,
        password,
        options: { data: userData }
      });
      if (error) return { user: null, error };
      if (data.session) {
        this.currentUser = data.user;
        const localUser = {
          id: data.user.id,
          email,
          name: userData.name || email.split('@')[0],
          supabase_user: data.user.id,
          createdAt: Utils.nowISO(),
          lastAccess: Utils.nowISO()
        };
        Storage.saveUser(localUser);
        Storage.setCurrentUser(localUser);
        return { user: data.user, error: null };
      }
      return { user: null, error: new Error('Confirme seu e-mail antes de fazer login. Verifique sua caixa de entrada.') };
    } catch (error) {
      return { user: null, error };
    }
  },

  async signIn(email, password) {
    if (!this.isReady()) {
      const users = Storage.getUsers();
      const user = users.find(u => u.email === email && u.password === btoa(password));
      if (user) {
        user.lastAccess = Utils.nowISO();
        Storage.saveUser(user);
        Storage.setCurrentUser(user);
        return { user, error: null };
      }
      return { user: null, error: new Error('Credenciais inválidas') };
    }

    try {
      const { data, error } = await this.client.auth.signInWithPassword({ email, password });
      if (error) {
        App?.showToast?.('Erro no login Supabase: ' + error.message, 'error');
        return { user: null, error };
      }
      this.currentUser = data.user;
      let localUser = Storage.getUsers().find(u => u.email === email);
      if (localUser) {
        localUser.supabase_user = data.user.id;
        localUser.lastAccess = Utils.nowISO();
      } else {
        localUser = {
          id: data.user.id,
          email,
          name: data.user.user_metadata?.name || email.split('@')[0],
          supabase_user: data.user.id,
          createdAt: Utils.nowISO(),
          lastAccess: Utils.nowISO()
        };
      }
      Storage.saveUser(localUser);
      Storage.setCurrentUser(localUser);
      return { user: data.user, error: null };
    } catch (error) {
      return { user: null, error };
    }
  },

  async signOut() {
    this.currentUser = null;
    if (!this.isReady()) {
      Storage.logout();
      return { error: null };
    }

    try {
      const { error } = await this.client.auth.signOut();
      Storage.logout();
      return { error };
    } catch (error) {
      return { error };
    }
  },

  async getSession() {
    if (!this.isReady()) {
      const user = Storage.getCurrentUser();
      return { session: user ? { user } : null, error: null };
    }

    try {
      const { data, error } = await this.client.auth.getSession();
      return { session: data.session, error };
    } catch (error) {
      return { session: null, error };
    }
  },

  async onAuthChange(callback) {
    if (!this.isReady()) return;
    this.client.auth.onAuthStateChange((event, session) => {
      callback(event, session);
    });
  },

  async getData(table, filters = {}) {
    if (!this.isReady()) {
      const storageKey = table;
      let data = Storage.get(storageKey) || [];
      if (filters.userId) {
        data = data.filter(item => item.userId === filters.userId);
      }
      return { data, error: null };
    }

    try {
      let query = this.client.from(table).select('*');
      Object.entries(filters).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          query = query.eq(key, value);
        }
      });
      const { data, error } = await query;
      return { data, error };
    } catch (error) {
      return { data: null, error };
    }
  },

  async insertData(table, data) {
    if (!this.isReady()) {
      const storageKey = table;
      const existing = Storage.get(storageKey) || [];
      const newItem = {
        ...data,
        id: data.id || Utils.generateId(),
        created_at: Utils.nowISO(),
        updated_at: Utils.nowISO()
      };
      existing.push(newItem);
      Storage.set(storageKey, existing);
      return { data: newItem, error: null };
    }

    try {
      const { data: result, error } = await this.client.from(table).insert(data).select().single();
      return { data: result, error };
    } catch (error) {
      return { data: null, error };
    }
  },

  async updateData(table, id, data) {
    if (!this.isReady()) {
      const storageKey = table;
      const items = Storage.get(storageKey) || [];
      const index = items.findIndex(item => item.id === id);
      if (index >= 0) {
        items[index] = { ...items[index], ...data, updated_at: Utils.nowISO() };
        Storage.set(storageKey, items);
        return { data: items[index], error: null };
      }
      return { data: null, error: new Error('Registro não encontrado') };
    }

    try {
      const { data: result, error } = await this.client.from(table).update(data).eq('id', id).select().single();
      return { data: result, error };
    } catch (error) {
      return { data: null, error };
    }
  },

  async deleteData(table, id) {
    if (!this.isReady()) {
      const storageKey = table;
      let items = Storage.get(storageKey) || [];
      items = items.filter(item => item.id !== id);
      Storage.set(storageKey, items);
      return { error: null };
    }

    try {
      const { error } = await this.client.from(table).delete().eq('id', id);
      return { error };
    } catch (error) {
      return { error };
    }
  },

  async uploadFile(bucket, path, file) {
    if (!this.isReady()) {
      console.warn('Supabase: Upload disponível apenas com configuração remota.');
      return { url: null, error: new Error('Storage local não suporta upload') };
    }

    try {
      const { data, error } = await this.client.storage.from(bucket).upload(path, file);
      if (error) return { url: null, error };
      const { data: urlData } = this.client.storage.from(bucket).getPublicUrl(path);
      return { url: urlData.publicUrl, error: null };
    } catch (error) {
      return { url: null, error };
    }
  },

  async query(table, column, operator, value) {
    if (!this.isReady()) {
      return { data: null, error: new Error('Supabase não configurado') };
    }

    try {
      const { data, error } = await this.client.from(table).select('*')[operator](column, value);
      return { data, error };
    } catch (error) {
      return { data: null, error };
    }
  },

  async getSharedData(userId) {
    const sharedAccounts = Storage.getSharedAccounts();
    const activeShares = sharedAccounts.filter(
      a => (a.ownerId === userId || a.sharedWithId === userId) && a.status === 'active'
    );

    const allUserIds = [userId];
    activeShares.forEach(s => {
      if (s.ownerId === userId) allUserIds.push(s.sharedWithId);
      else allUserIds.push(s.ownerId);
    });

    return allUserIds;
  }
};

window.SupabaseService = SupabaseService;
