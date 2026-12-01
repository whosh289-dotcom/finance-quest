-- Cloudflare D1 / SQLite Database Schema for Stock Quiz
-- Scale-ready schema for infinite questions, historical scenarios, and verifiable certificates

-- 1. Stocks & Assets Table
CREATE TABLE IF NOT EXISTS stocks (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  ticker TEXT NOT NULL UNIQUE,
  category TEXT NOT NULL CHECK(category IN ('Commodity', 'Index', 'Crypto', 'Equity')),
  region TEXT NOT NULL,
  popularity INTEGER NOT NULL DEFAULT 50,
  blurb TEXT,
  symbol TEXT,
  logo_url TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 2. Historical Scenarios & Market Regimes (The 1-trillion procedural scale foundation)
CREATE TABLE IF NOT EXISTS market_regimes (
  id TEXT PRIMARY KEY,
  regime_name TEXT NOT NULL, -- e.g. "Mania / Bubble Peak", "Liquidity Shock / Crash", "Rate Hike Bear Market", "Tech Supercycle"
  dilemma_type TEXT NOT NULL CHECK(dilemma_type IN ('peak', 'dip')),
  default_question TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 3. Questions Bank
CREATE TABLE IF NOT EXISTS questions (
  id TEXT PRIMARY KEY,
  stock_id TEXT NOT NULL REFERENCES stocks(id) ON DELETE CASCADE,
  ticker TEXT NOT NULL,
  year INTEGER NOT NULL,
  period TEXT,
  situation TEXT NOT NULL,
  question TEXT NOT NULL,
  note TEXT NOT NULL,
  difficulty TEXT NOT NULL CHECK(difficulty IN ('easy', 'medium', 'hard')),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 4. Question Options
CREATE TABLE IF NOT EXISTS question_options (
  id TEXT PRIMARY KEY,
  question_id TEXT NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  option_letter TEXT NOT NULL CHECK(option_letter IN ('A', 'B', 'C', 'D')),
  option_text TEXT NOT NULL,
  is_correct BOOLEAN NOT NULL DEFAULT 0
);

-- 5. Certificates Table (Audit-compliant with zero telemetry)
CREATE TABLE IF NOT EXISTS certificates (
  cert_id TEXT PRIMARY KEY,
  round_id TEXT,
  holder_name TEXT NOT NULL,
  level TEXT NOT NULL CHECK(level IN ('easy', 'medium', 'hard')),
  accuracy INTEGER NOT NULL,
  correct INTEGER NOT NULL,
  total INTEGER NOT NULL,
  created_date DATETIME DEFAULT CURRENT_TIMESTAMP,
  duration_seconds INTEGER,
  recovery_hash TEXT
);

-- Indexes for lightning fast queries (<1ms on Cloudflare D1 edge)
CREATE INDEX IF NOT EXISTS idx_questions_stock_diff ON questions(ticker, difficulty);
CREATE INDEX IF NOT EXISTS idx_questions_difficulty ON questions(difficulty);
CREATE INDEX IF NOT EXISTS idx_stocks_popularity ON stocks(popularity DESC);
CREATE INDEX IF NOT EXISTS idx_certificates_cert_id ON certificates(cert_id);
CREATE INDEX IF NOT EXISTS idx_certificates_recovery ON certificates(recovery_hash);

-- Free, keyless human check used before issuing or recovering a certificate.
CREATE TABLE IF NOT EXISTS human_challenges (
  id TEXT PRIMARY KEY,
  answer_hash TEXT NOT NULL,
  ip TEXT NOT NULL,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  used_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_human_challenges_ip ON human_challenges (ip, created_at);

CREATE TABLE IF NOT EXISTS lookup_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ip TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_lookup_log_ip ON lookup_log (ip, created_at);
