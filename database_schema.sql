-- ============================================================
-- ArusDuit Database Schema
-- Database: arusduit
-- Platform: Supabase (PostgreSQL)
-- ============================================================

-- 1. Profiles — extends Supabase auth.users
CREATE TABLE arusduit_profiles (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  full_name TEXT NOT NULL,
  avatar_url TEXT,
  currency TEXT DEFAULT 'IDR',
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 2. Categories
CREATE TABLE arusduit_categories (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  type TEXT CHECK (type IN ('income', 'expense')) NOT NULL,
  color TEXT DEFAULT '#0070d1',
  icon TEXT DEFAULT 'default',
  sort_order INT DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 3. Transactions
CREATE TABLE arusduit_transactions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  date DATE NOT NULL,
  type TEXT CHECK (type IN ('income', 'expense')) NOT NULL,
  category_id UUID REFERENCES arusduit_categories(id) ON DELETE SET NULL,
  description TEXT NOT NULL,
  amount BIGINT NOT NULL CHECK (amount > 0),
  method TEXT DEFAULT 'Transfer',
  note TEXT DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 4. Budgets
CREATE TABLE arusduit_budgets (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  category_id UUID REFERENCES arusduit_categories(id) ON DELETE CASCADE NOT NULL,
  amount BIGINT NOT NULL CHECK (amount > 0),
  month TEXT DEFAULT 'recurring', -- 'recurring' or format 'YYYY-MM'
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id, category_id, month)
);

-- ============================================================
-- Row Level Security (RLS)
-- ============================================================

ALTER TABLE arusduit_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE arusduit_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE arusduit_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE arusduit_budgets ENABLE ROW LEVEL SECURITY;

-- Profiles: users can only read/update their own profile
CREATE POLICY "Users can view own profile"
  ON arusduit_profiles FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON arusduit_profiles FOR UPDATE
  USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile"
  ON arusduit_profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

-- Categories: users can CRUD their own categories
CREATE POLICY "Users can manage own categories"
  ON arusduit_categories FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Transactions: users can CRUD their own transactions
CREATE POLICY "Users can manage own transactions"
  ON arusduit_transactions FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Budgets: users can CRUD their own budgets
CREATE POLICY "Users can manage own budgets"
  ON arusduit_budgets FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- ============================================================
-- Indexes for performance
-- ============================================================

CREATE INDEX idx_arusduit_transactions_user_date
  ON arusduit_transactions(user_id, date DESC);

CREATE INDEX idx_arusduit_transactions_user_type
  ON arusduit_transactions(user_id, type);

CREATE INDEX idx_arusduit_categories_user
  ON arusduit_categories(user_id);

CREATE INDEX idx_arusduit_budgets_user
  ON arusduit_budgets(user_id);

-- ============================================================
-- Function: auto-create profile on signup
-- ============================================================

CREATE OR REPLACE FUNCTION public.handle_new_arusduit_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.arusduit_profiles (id, full_name)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', 'User')
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_arusduit_user();

-- ============================================================
-- Default categories seeded on profile creation
-- ============================================================

CREATE OR REPLACE FUNCTION public.seed_arusduit_categories()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.arusduit_categories (user_id, name, type, color, sort_order) VALUES
    (NEW.id, 'Gaji Bersih',   'income',  '#0070d1', 1),
    (NEW.id, 'Bonus',         'income',  '#00b894', 2),
    (NEW.id, 'Freelance',     'income',  '#36a3ff', 3),
    (NEW.id, 'Makan & Minum', 'expense', '#00b894', 1),
    (NEW.id, 'Transportasi',  'expense', '#f5a623', 2),
    (NEW.id, 'Hiburan',       'expense', '#8b5cf6', 3),
    (NEW.id, 'Belanja',       'expense', '#d53b00', 4),
    (NEW.id, 'Tagihan',       'expense', '#c81b3a', 5),
    (NEW.id, 'Tabungan',      'expense', '#0f766e', 6);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_profile_created_seed_categories
  AFTER INSERT ON public.arusduit_profiles
  FOR EACH ROW EXECUTE FUNCTION public.seed_arusduit_categories();
