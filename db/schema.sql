-- Finance Quest: Class 12 commerce finance question bank. Questions are
-- imported from external openly licensed sources; no question text is
-- generated locally. Attribution and licence metadata are stored per row.
CREATE TABLE IF NOT EXISTS ncert_questions (
  id            TEXT PRIMARY KEY,
  class         INTEGER NOT NULL CHECK(class BETWEEN 1 AND 12),
  subject_id    INTEGER NOT NULL CHECK(subject_id BETWEEN 1 AND 3),
  subject       TEXT NOT NULL,
  topic_slug    TEXT NOT NULL,
  topic         TEXT NOT NULL,
  question      TEXT NOT NULL,
  option_a      TEXT NOT NULL,
  option_b      TEXT NOT NULL,
  option_c      TEXT NOT NULL,
  option_d      TEXT NOT NULL,
  correct_index INTEGER NOT NULL CHECK(correct_index BETWEEN 0 AND 3),
  explanation   TEXT NOT NULL,
  source_name   TEXT NOT NULL,
  source_url    TEXT NOT NULL,
  source_license TEXT,
  created_at    TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_ncert_questions_class ON ncert_questions (class);
CREATE INDEX IF NOT EXISTS idx_ncert_questions_topic ON ncert_questions (class, topic_slug);
CREATE INDEX IF NOT EXISTS idx_ncert_questions_subject ON ncert_questions (class, subject_id);

-- Anonymous per-browser user id. A correct answer is excluded from rotation for
-- the current cycle only. Once every question in the user's class is correct,
-- the cycle advances and the full bank becomes available again.
CREATE TABLE IF NOT EXISTS ncert_user_cycles (
  user_id        TEXT NOT NULL,
  class          INTEGER NOT NULL CHECK(class BETWEEN 1 AND 12),
  cycle          INTEGER NOT NULL DEFAULT 1,
  cycle_started_at TEXT NOT NULL,
  PRIMARY KEY (user_id, class)
);

CREATE TABLE IF NOT EXISTS ncert_question_usage (
  user_id        TEXT NOT NULL,
  class          INTEGER NOT NULL,
  cycle          INTEGER NOT NULL,
  question_id    TEXT NOT NULL,
  correct        INTEGER NOT NULL DEFAULT 0,
  last_answered_at TEXT NOT NULL,
  PRIMARY KEY (user_id, class, cycle, question_id)
);

CREATE INDEX IF NOT EXISTS idx_ncert_usage_rotation
  ON ncert_question_usage (user_id, class, cycle, correct);

CREATE TABLE IF NOT EXISTS ncert_round_results (
  round_id       TEXT PRIMARY KEY,
  user_id        TEXT NOT NULL,
  class          INTEGER NOT NULL,
  level          TEXT NOT NULL,
  correct        INTEGER NOT NULL,
  total          INTEGER NOT NULL,
  accuracy       INTEGER NOT NULL,
  duration_seconds INTEGER,
  cycle          INTEGER NOT NULL,
  cycle_completed INTEGER NOT NULL DEFAULT 0,
  cycle_reset    INTEGER NOT NULL DEFAULT 0,
  answers_json   TEXT NOT NULL,
  created_at     TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_ncert_results_user ON ncert_round_results (user_id, created_at);

CREATE TABLE IF NOT EXISTS certificates (
  cert_id      TEXT PRIMARY KEY,
  round_id     TEXT UNIQUE,
  holder_name  TEXT NOT NULL,
  level        TEXT NOT NULL,
  accuracy     INTEGER NOT NULL,
  correct      INTEGER NOT NULL,
  total        INTEGER NOT NULL,
  duration_seconds INTEGER,
  user_id      TEXT,
  created_date TEXT NOT NULL,
  recovery_hash TEXT
);

CREATE INDEX IF NOT EXISTS idx_certificates_created ON certificates (created_date);

-- Write guard: each proof-of-work challenge can be redeemed once.
CREATE TABLE IF NOT EXISTS challenge_uses (
  challenge TEXT PRIMARY KEY,
  used_at   TEXT NOT NULL
);

-- Write guard: per-IP issuance throttle.
CREATE TABLE IF NOT EXISTS issue_log (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  ip         TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_issue_log_ip ON issue_log (ip, created_at);

-- Recovery lookup throttle: name + recovery_code cannot be brute-forced freely.
CREATE TABLE IF NOT EXISTS lookup_log (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  ip         TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_lookup_log_ip ON lookup_log (ip, created_at);
CREATE INDEX IF NOT EXISTS idx_certificates_recovery ON certificates (recovery_hash);

-- Free "Are you human?" challenges: only a hash of the answer is stored.
CREATE TABLE IF NOT EXISTS human_challenges (
  id          TEXT PRIMARY KEY,
  answer_hash TEXT NOT NULL,
  ip          TEXT NOT NULL,
  created_at  TEXT NOT NULL,
  expires_at  TEXT NOT NULL,
  used_at     TEXT
);

CREATE INDEX IF NOT EXISTS idx_human_challenges_ip ON human_challenges (ip, created_at);
