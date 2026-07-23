const Auth = {
  currentUser: null,

  async init() {
    if (SupabaseService.isReady()) {
      const { session } = await SupabaseService.getSession();
      if (session?.user) {
        const localUser = {
          id: session.user.id,
          email: session.user.email,
          name: session.user.user_metadata?.name || session.user.email?.split('@')[0],
          supabase_user: session.user.id,
          lastAccess: Utils.nowISO()
        };
        Storage.saveUser(localUser);
        Storage.setCurrentUser(localUser);
        this.currentUser = localUser;
        return true;
      }
    }

    this.currentUser = Storage.getCurrentUser();
    if (this.currentUser) {
      this.currentUser.lastAccess = Utils.nowISO();
      Storage.saveUser(this.currentUser);
    }
    return !!this.currentUser;
  },

  showAuthPage() {
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    document.getElementById('page-auth').classList.add('active');
    document.querySelector('.nav').style.display = 'none';
    document.getElementById('app-bar').style.display = 'none';
    document.getElementById('fab-btn').style.display = 'none';
    document.getElementById('app-content').classList.add('auth-mode');
  },

  showApp() {
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    document.getElementById('page-dashboard').classList.add('active');
    document.querySelector('.nav').style.display = 'flex';
    document.getElementById('app-bar').style.display = 'block';
    document.getElementById('fab-btn').style.display = 'flex';
    document.getElementById('app-content').classList.remove('auth-mode');
  },

  renderAuthForms() {
    const container = document.getElementById('auth-container');
    container.innerHTML = `
      <div class="auth-logo">
        <h1>FinControl</h1>
        <p>Controle financeiro pessoal</p>
      </div>
      <div class="auth-card" id="auth-card">
        <div id="auth-form-container">
          <h2 id="auth-form-title">Entrar</h2>
          <p class="auth-subtitle" id="auth-form-subtitle">Acesse sua conta para continuar</p>

          <div id="auth-error" class="form-error mb-md" style="display:none"></div>

          <form id="auth-form" onsubmit="return false;">
            <div class="form-group" id="auth-name-group" style="display:none">
              <label class="form-label" for="auth-name">Nome</label>
              <input class="form-input" type="text" id="auth-name" placeholder="Seu nome" autocomplete="name">
            </div>
            <div class="form-group">
              <label class="form-label" for="auth-email">E-mail</label>
              <input class="form-input" type="email" id="auth-email" placeholder="seu@email.com" autocomplete="email" required>
            </div>
            <div class="form-group">
              <label class="form-label" for="auth-password">Senha</label>
              <input class="form-input" type="password" id="auth-password" placeholder="Sua senha" autocomplete="current-password" required>
            </div>
            <div class="form-group" id="auth-confirm-group" style="display:none">
              <label class="form-label" for="auth-confirm">Confirmar Senha</label>
              <input class="form-input" type="password" id="auth-confirm" placeholder="Confirme a senha" autocomplete="new-password">
            </div>
            <button type="submit" class="btn btn-primary btn-block btn-lg mt-md" id="auth-submit-btn">
              Entrar
            </button>
          </form>

          <div class="auth-divider">
            <span>ou</span>
          </div>

          <p class="auth-footer">
            <span id="auth-switch-text">Não tem uma conta?</span>
            <span class="auth-switch" id="auth-switch-btn">Criar conta</span>
          </p>
        </div>
      </div>
    `;

    this.bindAuthEvents();
  },

  bindAuthEvents() {
    const form = document.getElementById('auth-form');
    const switchBtn = document.getElementById('auth-switch-btn');
    const title = document.getElementById('auth-form-title');
    const subtitle = document.getElementById('auth-form-subtitle');
    const submitBtn = document.getElementById('auth-submit-btn');
    const nameGroup = document.getElementById('auth-name-group');
    const confirmGroup = document.getElementById('auth-confirm-group');
    const switchText = document.getElementById('auth-switch-text');
    let isLogin = true;

    switchBtn.addEventListener('click', () => {
      isLogin = !isLogin;
      if (isLogin) {
        title.textContent = 'Entrar';
        subtitle.textContent = 'Acesse sua conta para continuar';
        submitBtn.textContent = 'Entrar';
        switchBtn.textContent = 'Criar conta';
        switchText.textContent = 'Não tem uma conta?';
        nameGroup.style.display = 'none';
        confirmGroup.style.display = 'none';
        document.getElementById('auth-password').autocomplete = 'current-password';
      } else {
        title.textContent = 'Criar Conta';
        subtitle.textContent = 'Cadastre-se para começar';
        submitBtn.textContent = 'Criar Conta';
        switchBtn.textContent = 'Entrar';
        switchText.textContent = 'Já tem uma conta?';
        nameGroup.style.display = 'block';
        confirmGroup.style.display = 'block';
        document.getElementById('auth-password').autocomplete = 'new-password';
      }
      document.getElementById('auth-error').style.display = 'none';
    });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = document.getElementById('auth-email').value.trim();
      const password = document.getElementById('auth-password').value;
      const errorEl = document.getElementById('auth-error');

      errorEl.style.display = 'none';

      if (!email || !password) {
        this.showError('Preencha todos os campos obrigatórios.');
        return;
      }

      if (!Utils.isValidEmail(email)) {
        this.showError('Informe um e-mail válido.');
        return;
      }

      submitBtn.disabled = true;
      submitBtn.textContent = isLogin ? 'Entrando...' : 'Criando conta...';

      if (isLogin) {
        const { user, error } = await SupabaseService.signIn(email, password);
        if (error) {
          this.showError(error.message || 'Erro ao fazer login. Verifique suas credenciais.');
          submitBtn.disabled = false;
          submitBtn.textContent = 'Entrar';
          return;
        }
        if (user) {
          App.initializeApp(user);
        }
      } else {
        const name = document.getElementById('auth-name').value.trim();
        const confirm = document.getElementById('auth-confirm').value;

        if (!name) {
          this.showError('Informe seu nome.');
          submitBtn.disabled = false;
          submitBtn.textContent = 'Criar Conta';
          return;
        }

        if (password.length < 6) {
          this.showError('A senha deve ter pelo menos 6 caracteres.');
          submitBtn.disabled = false;
          submitBtn.textContent = 'Criar Conta';
          return;
        }

        if (password !== confirm) {
          this.showError('As senhas não conferem.');
          submitBtn.disabled = false;
          submitBtn.textContent = 'Criar Conta';
          return;
        }

        const { user, error } = await SupabaseService.signUp(email, password, { name });
        if (error) {
          this.showError(error.message || 'Erro ao criar conta.');
          submitBtn.disabled = false;
          submitBtn.textContent = 'Criar Conta';
          return;
        }
        if (user) {
          App.initializeApp(user);
        }
      }
    });
  },

  showError(message) {
    const errorEl = document.getElementById('auth-error');
    errorEl.textContent = message;
    errorEl.style.display = 'block';
  },

  async logout() {
    await SupabaseService.signOut();
    Storage.logout();
    this.currentUser = null;
    this.showAuthPage();
    this.renderAuthForms();
    App.showToast('Sessão encerrada.', 'info');
  }
};

window.Auth = Auth;
