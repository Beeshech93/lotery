-- ==============================================================
-- LOTO509 - Supabase PostgreSQL Schema & Initial Seed
-- Paste and run this file in: Supabase Dashboard -> SQL Editor
-- Safe to run multiple times (idempotent)
-- ==============================================================

-- 1. Configuration Table
CREATE TABLE IF NOT EXISTS loto_config (
  id VARCHAR(50) PRIMARY KEY,
  company_name VARCHAR(255) NOT NULL,
  company_subtitle VARCHAR(255),
  pos_id VARCHAR(100),
  branch_name VARCHAR(255),
  phone VARCHAR(100),
  currency VARCHAR(10) DEFAULT 'MXN',
  currency_symbol VARCHAR(10) DEFAULT 'MX$',
  cancellation_window_minutes INT DEFAULT 5,
  max_bet_per_number NUMERIC DEFAULT 5000,
  min_bet NUMERIC DEFAULT 5,
  multipliers JSONB NOT NULL,
  disclaimer_ht TEXT,
  disclaimer_fr TEXT,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Draws Table
CREATE TABLE IF NOT EXISTS loto_draws (
  id VARCHAR(50) PRIMARY KEY,
  state VARCHAR(10) NOT NULL,
  name_fr VARCHAR(100) NOT NULL,
  name_ht VARCHAR(100) NOT NULL,
  time_period VARCHAR(20) NOT NULL,
  cutoff_time VARCHAR(10) NOT NULL,
  draw_time VARCHAR(10) NOT NULL,
  timezone VARCHAR(50) DEFAULT 'America/New_York',
  enabled BOOLEAN DEFAULT true,
  manual_override VARCHAR(20),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. Tickets Table
CREATE TABLE IF NOT EXISTS loto_tickets (
  id VARCHAR(50) PRIMARY KEY,
  barcode VARCHAR(50) NOT NULL,
  security_code VARCHAR(50) NOT NULL,
  draw_id VARCHAR(50) NOT NULL,
  draw_name_fr VARCHAR(100),
  draw_name_ht VARCHAR(100),
  draw_date VARCHAR(20) NOT NULL,
  draw_time VARCHAR(20),
  total_amount NUMERIC NOT NULL,
  currency VARCHAR(10) DEFAULT 'MXN',
  currency_symbol VARCHAR(10) DEFAULT 'MX$',
  status VARCHAR(20) DEFAULT 'pending',
  plays JSONB NOT NULL,
  winnings JSONB,
  branch_name VARCHAR(255),
  pos_id VARCHAR(100),
  seller_id VARCHAR(100),
  seller_name VARCHAR(255),
  signature VARCHAR(255),
  cancelled_at TIMESTAMP WITH TIME ZONE,
  paid_at TIMESTAMP WITH TIME ZONE,
  paid_by VARCHAR(100),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 4. Results Table
CREATE TABLE IF NOT EXISTS loto_results (
  id VARCHAR(100) PRIMARY KEY,
  draw_id VARCHAR(50) NOT NULL,
  draw_date VARCHAR(20) NOT NULL,
  lot1 VARCHAR(10) NOT NULL,
  lot2 VARCHAR(10) NOT NULL,
  lot3 VARCHAR(10) NOT NULL,
  pick3 VARCHAR(10),
  pick4 VARCHAR(10),
  entered_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  verified BOOLEAN DEFAULT true
);

-- 5. Blocked / Bet Limits Table
CREATE TABLE IF NOT EXISTS loto_blocked_numbers (
  id VARCHAR(100) PRIMARY KEY,
  draw_id VARCHAR(50) NOT NULL,
  number_key VARCHAR(50) NOT NULL,
  game_type VARCHAR(50) DEFAULT 'bolette',
  amount NUMERIC NOT NULL DEFAULT 0,
  reason TEXT DEFAULT '',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 6. Users Table (POS Agents, Moderators & Admins)
CREATE TABLE IF NOT EXISTS loto_users (
  id VARCHAR(50) PRIMARY KEY,
  username VARCHAR(100) UNIQUE NOT NULL,
  pin VARCHAR(20) NOT NULL,
  password VARCHAR(255) NOT NULL,
  name VARCHAR(255) NOT NULL,
  role VARCHAR(20) DEFAULT 'agent',
  pos_id VARCHAR(100),
  branch_name VARCHAR(255),
  country VARCHAR(5) DEFAULT 'HT',
  team_name VARCHAR(100),
  supervisor_id VARCHAR(50),
  commission_rate NUMERIC(5,2) DEFAULT 8.00,
  moderator_commission_rate NUMERIC(5,2) DEFAULT 2.00,
  last_controlled_at TIMESTAMP WITH TIME ZONE,
  last_controlled_by VARCHAR(100),
  control_notes TEXT,
  control_status VARCHAR(50) DEFAULT 'conforme',
  device_fingerprint VARCHAR(255),
  enabled BOOLEAN DEFAULT true,
  last_login TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 7. POS Audit & Control History Table
CREATE TABLE IF NOT EXISTS loto_pos_controls (
  id VARCHAR(100) PRIMARY KEY,
  pos_id VARCHAR(100) NOT NULL,
  user_id VARCHAR(50),
  username VARCHAR(100),
  controlled_by VARCHAR(100) NOT NULL,
  controlled_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  status VARCHAR(50) DEFAULT 'conforme',
  notes TEXT,
  cash_verified NUMERIC DEFAULT 0,
  device_id_verified VARCHAR(255)
);

-- ==============================================================
-- Indexes for fast lookups
-- ==============================================================
CREATE INDEX IF NOT EXISTS idx_tickets_draw ON loto_tickets(draw_id, draw_date);
CREATE INDEX IF NOT EXISTS idx_tickets_barcode ON loto_tickets(barcode);
CREATE INDEX IF NOT EXISTS idx_tickets_security ON loto_tickets(security_code);
CREATE INDEX IF NOT EXISTS idx_results_draw ON loto_results(draw_id, draw_date);
CREATE UNIQUE INDEX IF NOT EXISTS idx_blocked_draw_num ON loto_blocked_numbers(draw_id, number_key);
CREATE INDEX IF NOT EXISTS idx_pos_controls_pos ON loto_pos_controls(pos_id, controlled_at DESC);

-- ==============================================================
-- Row Level Security (RLS)
-- Locks down direct access via Supabase anon/public API key.
-- The Express backend connects using DATABASE_URL / SUPABASE_DB_URL
-- (postgres role), which bypasses RLS automatically.
-- ==============================================================
ALTER TABLE loto_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE loto_draws ENABLE ROW LEVEL SECURITY;
ALTER TABLE loto_tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE loto_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE loto_blocked_numbers ENABLE ROW LEVEL SECURITY;
ALTER TABLE loto_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE loto_pos_controls ENABLE ROW LEVEL SECURITY;

-- ==============================================================
-- Initial Seed Data
-- ==============================================================
INSERT INTO loto_config (
  id, company_name, company_subtitle, pos_id, branch_name, phone,
  currency, currency_symbol, cancellation_window_minutes, max_bet_per_number,
  min_bet, multipliers, disclaimer_ht, disclaimer_fr
) VALUES (
  'main',
  'LOTO509',
  'New York • Florida • Georgia',
  'POS-SUNMI-01',
  'Santral Petyonvil / Pétion-Ville',
  '+1 (305) 555-0199 / +509 3712-3456',
  'MXN',
  'MX$',
  5,
  5000,
  5,
  '{"bolette_lot1":50,"bolette_lot2":20,"bolette_lot3":10,"mariage":1000,"loto3":500,"loto4":5000}'::jsonb,
  'Tikè sa a valab pandan 90 jou sèlman. Pa gen ranbousman si tikè a pèdi oubyen chire.',
  'Ce billet est valable pendant 90 jours seulement. Aucun remboursement en cas de perte ou détérioration.'
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO loto_draws (id, state, name_fr, name_ht, time_period, cutoff_time, draw_time, timezone, enabled, manual_override)
VALUES
  ('ny_midday', 'NY', 'New York Midi', 'Nouyòk Midi', 'midday', '14:15', '14:30', 'America/New_York', true, NULL),
  ('ny_evening', 'NY', 'New York Soir', 'Nouyòk Swè', 'evening', '22:15', '22:30', 'America/New_York', true, NULL),
  ('fl_midday', 'FL', 'Floride Midi', 'Florid Midi', 'midday', '13:15', '13:30', 'America/New_York', true, NULL),
  ('fl_evening', 'FL', 'Floride Soir', 'Florid Swè', 'evening', '21:15', '21:45', 'America/New_York', true, NULL),
  ('ga_midday', 'GA', 'Géorgie Midi', 'Jòdja Midi', 'midday', '12:15', '12:29', 'America/New_York', true, NULL),
  ('ga_evening', 'GA', 'Géorgie Soir', 'Jòdja Swè', 'evening', '18:45', '19:00', 'America/New_York', true, NULL)
ON CONFLICT (id) DO NOTHING;

INSERT INTO loto_users (id, username, pin, password, name, role, pos_id, branch_name, country, team_name, supervisor_id, enabled)
VALUES
  ('usr_admin', 'admin', '5090', 'admin509', 'Administrateur Central LOTO509', 'admin', 'POS-ADMIN-00', 'Direksyon Jeneral LOTO509', 'HT', 'Direksyon Santral', NULL, true),
  ('usr_mod_01', 'mod1', '4040', 'mod509', 'Alain Dessalines (Lidè Ekip Nò)', 'moderator', 'POS-MOD-01', 'Ekip Nò & Dèlma', 'HT', 'Ekip Nò', 'usr_admin', true),
  ('usr_agent_01', 'agent1', '1234', '1234', 'Jean-Baptiste Pierre (Petyonvil)', 'agent', 'POS-SUNMI-01', 'Santral Petyonvil / Pétion-Ville', 'HT', 'Ekip Santral', 'usr_admin', true),
  ('usr_agent_02', 'agent2', '5678', '5678', 'Marie-Claire Joseph (Dèlma)', 'agent', 'POS-SUNMI-02', 'Sikisal Dèlma 33 / Delmas', 'HT', 'Ekip Nò', 'usr_mod_01', true)
ON CONFLICT (username) DO NOTHING;
