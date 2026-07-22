-- ============================================
-- FINCONTROL - Schema Supabase
-- Execute todo este script no SQL Editor do Supabase
-- ============================================

-- EXTENSÕES
create extension if not exists "uuid-ossp";
create extension if not exists "pgcrypto";

-- ============================================
-- TABELAS
-- ============================================

-- USERS (estendida do auth.users do Supabase)
create table if not exists public.profiles (
  id uuid references auth.users on delete cascade primary key,
  name text not null default '',
  email text,
  avatar_url text,
  currency text default 'BRL',
  language text default 'pt-BR',
  theme text default 'light',
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  last_access timestamptz default now()
);

-- CATEGORIES
create table if not exists public.categories (
  id uuid default gen_random_uuid() primary key,
  user_id uuid not null,
  name text not null,
  icon text default 'circle',
  color text default '#6C5CE7',
  type text not null check (type in ('income', 'expense')),
  "order" int default 0,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- TRANSACTIONS (receitas e despesas)
create table if not exists public.transactions (
  id uuid default gen_random_uuid() primary key,
  user_id uuid not null,
  type text not null check (type in ('income', 'expense')),
  name text not null,
  description text default '',
  value decimal(12,2) not null check (value > 0),
  category_id uuid references public.categories(id) on delete set null,
  date date not null default current_date,
  time time default '00:00',
  payment_method text default '',
  status text default 'paid' check (status in ('paid', 'pending', 'overdue')),
  recurring boolean default false,
  installments int default 1,
  installment_number int default 1,
  observation text default '',
  attachment_url text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- FIXED EXPENSES
create table if not exists public.fixed_expenses (
  id uuid default gen_random_uuid() primary key,
  user_id uuid not null,
  name text not null,
  value decimal(12,2) not null check (value > 0),
  category_id uuid references public.categories(id) on delete set null,
  due_day int not null check (due_day between 1 and 31),
  status text default 'pending' check (status in ('paid', 'pending', 'overdue')),
  observation text default '',
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- GOALS
create table if not exists public.goals (
  id uuid default gen_random_uuid() primary key,
  user_id uuid not null,
  name text not null,
  target_value decimal(12,2) not null check (target_value > 0),
  current_value decimal(12,2) default 0 check (current_value >= 0),
  deadline date,
  description text default '',
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- REPORTS
create table if not exists public.reports (
  id uuid default gen_random_uuid() primary key,
  user_id uuid not null,
  month int not null check (month between 0 and 11),
  year int not null,
  file_name text,
  generated_at timestamptz default now()
);

-- SHARED ACCOUNTS
create table if not exists public.shared_accounts (
  id uuid default gen_random_uuid() primary key,
  owner_id uuid not null,
  shared_with_email text not null,
  shared_with_id uuid,
  status text default 'pending' check (status in ('pending', 'active', 'rejected', 'removed')),
  invited_at timestamptz default now(),
  accepted_at timestamptz,
  removed_at timestamptz
);

-- NOTIFICATIONS
create table if not exists public.notifications (
  id uuid default gen_random_uuid() primary key,
  user_id uuid not null,
  title text not null,
  message text,
  type text default 'info' check (type in ('info', 'success', 'warning', 'error')),
  read boolean default false,
  link text,
  created_at timestamptz default now()
);

-- ACTIVITY LOGS
create table if not exists public.activity_logs (
  id uuid default gen_random_uuid() primary key,
  user_id uuid,
  entity text not null,
  entity_id text,
  action text not null,
  details text default '',
  metadata jsonb default '{}',
  created_at timestamptz default now()
);

-- ATTACHMENTS
create table if not exists public.attachments (
  id uuid default gen_random_uuid() primary key,
  user_id uuid not null,
  transaction_id uuid references public.transactions(id) on delete cascade,
  file_name text not null,
  file_url text not null,
  file_size int,
  mime_type text,
  created_at timestamptz default now()
);

-- USER SETTINGS
create table if not exists public.settings (
  id uuid default gen_random_uuid() primary key,
  user_id uuid not null unique,
  theme text default 'light',
  currency text default 'BRL',
  language text default 'pt-BR',
  notifications_enabled boolean default true,
  monthly_report_auto boolean default false,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- ============================================
-- ÍNDICES
-- ============================================

create index if not exists idx_transactions_user_id on public.transactions(user_id);
create index if not exists idx_transactions_date on public.transactions(date);
create index if not exists idx_transactions_type on public.transactions(type);
create index if not exists idx_transactions_category on public.transactions(category_id);
create index if not exists idx_transactions_user_date on public.transactions(user_id, date);
create index if not exists idx_fixed_expenses_user on public.fixed_expenses(user_id);
create index if not exists idx_goals_user on public.goals(user_id);
create index if not exists idx_categories_user on public.categories(user_id);
create index if not exists idx_shared_accounts_owner on public.shared_accounts(owner_id);
create index if not exists idx_shared_accounts_shared on public.shared_accounts(shared_with_id);
create index if not exists idx_notifications_user on public.notifications(user_id);
create index if not exists idx_notifications_read on public.notifications(user_id, read);
create index if not exists idx_activity_logs_user on public.activity_logs(user_id);
create index if not exists idx_activity_logs_created on public.activity_logs(created_at desc);

-- ============================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================
-- RLS desabilitado: a autenticação é feita no frontend,
-- não via Supabase Auth. As colunas user_id são usadas
-- apenas para filtrar dados por usuário na aplicação.
-- ============================================
-- FUNCTIONS & TRIGGERS
-- ============================================

-- Trigger: criar profile automaticamente ao cadastrar
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, name, email, created_at, updated_at, last_access)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)),
    new.email,
    now(),
    now(),
    now()
  );

  insert into public.settings (user_id)
  values (new.id);

  -- Categorias padrao para o novo usuario
  insert into public.categories (user_id, name, icon, color, type, "order") values
    (new.id, 'Salário', 'briefcase', '#00B894', 'income', 1),
    (new.id, 'Freelance', 'laptop', '#6C5CE7', 'income', 2),
    (new.id, 'Investimentos', 'trending-up', '#FDCB6E', 'income', 3),
    (new.id, 'Presente', 'gift', '#E17055', 'income', 4),
    (new.id, 'Outros', 'plus-circle', '#74B9FF', 'income', 5),
    (new.id, 'Alimentação', 'coffee', '#D63031', 'expense', 1),
    (new.id, 'Transporte', 'truck', '#E17055', 'expense', 2),
    (new.id, 'Moradia', 'home', '#6C5CE7', 'expense', 3),
    (new.id, 'Saúde', 'heart', '#FF7675', 'expense', 4),
    (new.id, 'Educação', 'book-open', '#74B9FF', 'expense', 5),
    (new.id, 'Lazer', 'gamepad', '#A29BFE', 'expense', 6),
    (new.id, 'Assinaturas', 'repeat', '#00CEC9', 'expense', 7),
    (new.id, 'Compras', 'shopping-bag', '#FDCB6E', 'expense', 8),
    (new.id, 'Serviços', 'tool', '#636E72', 'expense', 9),
    (new.id, 'Outros', 'more-horizontal', '#B2BEC3', 'expense', 10);

  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Funcao: atualizar updated_at automaticamente
create or replace function public.update_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

-- Triggers para updated_at
drop trigger if exists update_profiles_updated_at on public.profiles;
create trigger update_profiles_updated_at
  before update on public.profiles
  for each row execute procedure public.update_updated_at();

drop trigger if exists update_categories_updated_at on public.categories;
create trigger update_categories_updated_at
  before update on public.categories
  for each row execute procedure public.update_updated_at();

drop trigger if exists update_transactions_updated_at on public.transactions;
create trigger update_transactions_updated_at
  before update on public.transactions
  for each row execute procedure public.update_updated_at();

drop trigger if exists update_fixed_expenses_updated_at on public.fixed_expenses;
create trigger update_fixed_expenses_updated_at
  before update on public.fixed_expenses
  for each row execute procedure public.update_updated_at();

drop trigger if exists update_goals_updated_at on public.goals;
create trigger update_goals_updated_at
  before update on public.goals
  for each row execute procedure public.update_updated_at();

drop trigger if exists update_settings_updated_at on public.settings;
create trigger update_settings_updated_at
  before update on public.settings
  for each row execute procedure public.update_updated_at();

-- ============================================
-- VIEWS UTEIS
-- ============================================

-- Resumo mensal do usuario
create or replace view public.monthly_summary as
select
  t.user_id,
  date_trunc('month', t.date)::date as month,
  count(*) filter (where t.type = 'income') as income_count,
  count(*) filter (where t.type = 'expense') as expense_count,
  coalesce(sum(t.value) filter (where t.type = 'income'), 0) as total_income,
  coalesce(sum(t.value) filter (where t.type = 'expense'), 0) as total_expense,
  coalesce(sum(t.value) filter (where t.type = 'income'), 0) -
  coalesce(sum(t.value) filter (where t.type = 'expense'), 0) as balance
from public.transactions t
group by t.user_id, date_trunc('month', t.date)::date;

-- Gastos por categoria no mes corrente
create or replace view public.expenses_by_category as
select
  t.user_id,
  t.category_id,
  c.name as category_name,
  c.color as category_color,
  date_trunc('month', t.date)::date as month,
  count(*) as transaction_count,
  sum(t.value) as total
from public.transactions t
left join public.categories c on c.id = t.category_id
where t.type = 'expense'
group by t.user_id, t.category_id, c.name, c.color, date_trunc('month', t.date)::date;
