PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS sponsors (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  contact_email TEXT,
  is_demo INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS learners (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  phone TEXT NOT NULL UNIQUE,
  verification TEXT NOT NULL DEFAULT 'SIMULATED',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS campaigns (
  id TEXT PRIMARY KEY,
  sponsor_id TEXT NOT NULL REFERENCES sponsors(id),
  title TEXT NOT NULL,
  subject TEXT NOT NULL,
  level TEXT NOT NULL,
  curriculum TEXT NOT NULL,
  topic TEXT NOT NULL,
  description TEXT NOT NULL,
  reward_label TEXT NOT NULL,
  reward_mb INTEGER NOT NULL CHECK (reward_mb > 0),
  capacity INTEGER NOT NULL CHECK (capacity > 0),
  budget_mb INTEGER NOT NULL CHECK (budget_mb >= 0),
  pass_threshold INTEGER NOT NULL CHECK (pass_threshold BETWEEN 1 AND 100),
  pre_question_count INTEGER NOT NULL DEFAULT 6,
  post_question_count INTEGER NOT NULL DEFAULT 10,
  assessment_cooldown_seconds INTEGER NOT NULL DEFAULT 20,
  status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'PAUSED', 'CLOSED')),
  is_demo INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  mission_key TEXT
);

CREATE TABLE IF NOT EXISTS lessons (
  id TEXT PRIMARY KEY,
  campaign_id TEXT NOT NULL REFERENCES campaigns(id),
  title TEXT NOT NULL,
  objectives TEXT NOT NULL,
  content TEXT NOT NULL,
  estimated_minutes INTEGER NOT NULL DEFAULT 12,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS lesson_completions (
  learner_id TEXT NOT NULL REFERENCES learners(id),
  lesson_id TEXT NOT NULL REFERENCES lessons(id),
  campaign_id TEXT NOT NULL REFERENCES campaigns(id),
  completed_at TEXT NOT NULL,
  PRIMARY KEY (learner_id, lesson_id)
);

CREATE TABLE IF NOT EXISTS assessment_sessions (
  id TEXT PRIMARY KEY,
  learner_id TEXT NOT NULL REFERENCES learners(id),
  campaign_id TEXT NOT NULL REFERENCES campaigns(id),
  phase TEXT NOT NULL CHECK (phase IN ('PRE', 'POST')),
  questions TEXT NOT NULL,
  used INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS assessment_attempts (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL UNIQUE REFERENCES assessment_sessions(id),
  learner_id TEXT NOT NULL REFERENCES learners(id),
  campaign_id TEXT NOT NULL REFERENCES campaigns(id),
  phase TEXT NOT NULL CHECK (phase IN ('PRE', 'POST')),
  score INTEGER NOT NULL CHECK (score >= 0),
  total INTEGER NOT NULL CHECK (total > 0),
  percentage REAL NOT NULL,
  passed INTEGER NOT NULL CHECK (passed IN (0, 1)),
  answers TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS reward_transactions (
  id TEXT PRIMARY KEY,
  learner_id TEXT NOT NULL REFERENCES learners(id),
  campaign_id TEXT NOT NULL REFERENCES campaigns(id),
  amount_mb INTEGER NOT NULL CHECK (amount_mb > 0),
  status TEXT NOT NULL CHECK (status IN (
    'ELIGIBLE', 'PENDING', 'ISSUING', 'ISSUED', 'RECONCILIATION',
    'RETRY', 'MANUAL_REVIEW', 'EXPIRED', 'TERMINAL_FAILURE'
  )),
  provider_ref TEXT,
  idempotency_key TEXT NOT NULL UNIQUE,
  attempt_count INTEGER NOT NULL DEFAULT 0 CHECK (attempt_count >= 0),
  last_error TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE (learner_id, campaign_id)
);

CREATE TABLE IF NOT EXISTS provider_transactions (
  id TEXT PRIMARY KEY,
  provider TEXT NOT NULL,
  request_key TEXT NOT NULL UNIQUE,
  learner_id TEXT NOT NULL,
  campaign_id TEXT NOT NULL,
  amount_mb INTEGER NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('PROCESSED', 'REJECTED')),
  mode TEXT NOT NULL,
  provider_ref TEXT UNIQUE,
  failure_reason TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS ledger_events (
  id TEXT PRIMARY KEY,
  transaction_id TEXT NOT NULL REFERENCES reward_transactions(id),
  campaign_id TEXT NOT NULL REFERENCES campaigns(id),
  event_type TEXT NOT NULL CHECK (event_type IN (
    'RESERVE', 'ISSUE_ATTEMPT', 'DELIVERY_CONFIRMED', 'RELEASE', 'MANUAL_REVIEW'
  )),
  amount_mb INTEGER NOT NULL CHECK (amount_mb >= 0),
  note TEXT,
  provider_ref TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_transactions_campaign ON reward_transactions(campaign_id);
CREATE INDEX IF NOT EXISTS idx_transactions_learner ON reward_transactions(learner_id);
CREATE INDEX IF NOT EXISTS idx_ledger_campaign ON ledger_events(campaign_id);
CREATE INDEX IF NOT EXISTS idx_ledger_transaction ON ledger_events(transaction_id);
CREATE INDEX IF NOT EXISTS idx_attempts_learner_campaign ON assessment_attempts(learner_id, campaign_id);
CREATE INDEX IF NOT EXISTS idx_sessions_learner ON assessment_sessions(learner_id, campaign_id);

-- Defence in depth: even if application logic regressed, the database itself
-- refuses a reservation that would exceed campaign capacity or budget.
CREATE TRIGGER IF NOT EXISTS reward_capacity_guard
BEFORE INSERT ON reward_transactions
BEGIN
  SELECT CASE WHEN (
    (SELECT capacity FROM campaigns WHERE id = NEW.campaign_id) <=
    (SELECT COUNT(*) FROM reward_transactions
     WHERE campaign_id = NEW.campaign_id
       AND status IN ('PENDING', 'ISSUING', 'ISSUED', 'RECONCILIATION', 'RETRY', 'MANUAL_REVIEW'))
  ) THEN RAISE(ABORT, 'campaign_capacity_exceeded') END;
END;

CREATE TRIGGER IF NOT EXISTS reward_budget_guard
BEFORE INSERT ON reward_transactions
BEGIN
  SELECT CASE WHEN (
    (SELECT budget_mb FROM campaigns WHERE id = NEW.campaign_id) <
    NEW.amount_mb + COALESCE((
      SELECT SUM(amount_mb) FROM reward_transactions
      WHERE campaign_id = NEW.campaign_id
        AND status IN ('PENDING', 'ISSUING', 'ISSUED', 'RECONCILIATION', 'RETRY', 'MANUAL_REVIEW')
    ), 0)
  ) THEN RAISE(ABORT, 'campaign_budget_exceeded') END;
END;

-- The ledger is append-only: historical financial events can never be rewritten or deleted.
CREATE TRIGGER IF NOT EXISTS ledger_events_no_update
BEFORE UPDATE ON ledger_events
BEGIN
  SELECT RAISE(ABORT, 'ledger_events is append-only');
END;

CREATE TRIGGER IF NOT EXISTS ledger_events_no_delete
BEFORE DELETE ON ledger_events
BEGIN
  SELECT RAISE(ABORT, 'ledger_events is append-only');
END;

-- ============================================================
-- Expansion: multi-subject, multilingual, sponsorship, community fund
-- ============================================================

CREATE TABLE IF NOT EXISTS campaign_localizations (
  campaign_id TEXT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
  language TEXT NOT NULL CHECK (language IN ('en', 'sn', 'nd')),
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  topic TEXT NOT NULL,
  reward_label TEXT NOT NULL,
  review_status TEXT NOT NULL DEFAULT 'DRAFT',
  updated_at TEXT NOT NULL,
  PRIMARY KEY (campaign_id, language)
);

CREATE TABLE IF NOT EXISTS lesson_localizations (
  lesson_id TEXT NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
  language TEXT NOT NULL CHECK (language IN ('en', 'sn', 'nd')),
  title TEXT NOT NULL,
  objectives TEXT NOT NULL,
  content TEXT NOT NULL,
  review_status TEXT NOT NULL DEFAULT 'DRAFT',
  updated_at TEXT NOT NULL,
  PRIMARY KEY (lesson_id, language)
);

CREATE TABLE IF NOT EXISTS sponsor_applications (
  id TEXT PRIMARY KEY,
  reference TEXT NOT NULL UNIQUE,
  organisation_name TEXT NOT NULL,
  organisation_type TEXT NOT NULL,
  industry TEXT,
  contact_name TEXT NOT NULL,
  official_email TEXT NOT NULL,
  phone TEXT NOT NULL,
  website TEXT,
  interests_json TEXT NOT NULL,
  funding_capacity_cents INTEGER,
  message TEXT,
  status TEXT NOT NULL DEFAULT 'SUBMITTED'
    CHECK (status IN ('SUBMITTED', 'UNDER_REVIEW', 'APPROVED', 'REJECTED')),
  review_note TEXT,
  reviewed_by TEXT,
  reviewed_at TEXT,
  sponsor_id TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_sponsor_apps_status ON sponsor_applications(status);
CREATE INDEX IF NOT EXISTS idx_sponsor_apps_email ON sponsor_applications(official_email);

CREATE TABLE IF NOT EXISTS admin_users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  access_code_hash TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS auth_sessions (
  id TEXT PRIMARY KEY,
  token_hash TEXT NOT NULL UNIQUE,
  role TEXT NOT NULL CHECK (role IN ('learner', 'sponsor', 'admin')),
  learner_id TEXT REFERENCES learners(id) ON DELETE CASCADE,
  sponsor_id TEXT REFERENCES sponsors(id) ON DELETE CASCADE,
  admin_id TEXT REFERENCES admin_users(id) ON DELETE CASCADE,
  demo_mode INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_auth_sessions_expiry ON auth_sessions(expires_at);

CREATE TABLE IF NOT EXISTS admin_audit_log (
  id TEXT PRIMARY KEY,
  actor_id TEXT NOT NULL,
  action TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id TEXT NOT NULL,
  details TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS community_contributions (
  id TEXT PRIMARY KEY,
  reference TEXT NOT NULL UNIQUE,
  contributor_name TEXT,
  contributor_message TEXT,
  is_anonymous INTEGER NOT NULL DEFAULT 0 CHECK (is_anonymous IN (0, 1)),
  amount_cents INTEGER NOT NULL CHECK (amount_cents > 0),
  currency TEXT NOT NULL DEFAULT 'USD',
  purpose TEXT NOT NULL CHECK (purpose IN ('GENERAL', 'MATHEMATICS', 'COMBINED_SCIENCE', 'GEOGRAPHY')),
  status TEXT NOT NULL DEFAULT 'PENDING'
    CHECK (status IN ('PENDING', 'CONFIRMED', 'FAILED', 'REVERSED')),
  simulated INTEGER NOT NULL DEFAULT 1,
  payment_provider TEXT NOT NULL DEFAULT 'simulated',
  payment_ref TEXT UNIQUE,
  idempotency_key TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  confirmed_at TEXT,
  reversed_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_contributions_status ON community_contributions(status);
CREATE INDEX IF NOT EXISTS idx_contributions_purpose ON community_contributions(purpose);

CREATE TABLE IF NOT EXISTS community_ledger_events (
  id TEXT PRIMARY KEY,
  event_type TEXT NOT NULL CHECK (event_type IN (
    'CONTRIBUTION_RECORDED', 'CONTRIBUTION_CONFIRMED', 'CONTRIBUTION_REVERSED',
    'FUNDS_ALLOCATED', 'DATA_PURCHASE_CONFIRMED', 'ALLOCATION_RELEASED'
  )),
  reference_id TEXT NOT NULL,
  contribution_id TEXT,
  allocation_id TEXT,
  purchase_id TEXT,
  amount_cents INTEGER NOT NULL CHECK (amount_cents >= 0),
  currency TEXT NOT NULL DEFAULT 'USD',
  explanation TEXT NOT NULL,
  campaign_id TEXT REFERENCES campaigns(id),
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_community_ledger_reference ON community_ledger_events(reference_id);
CREATE INDEX IF NOT EXISTS idx_community_ledger_campaign ON community_ledger_events(campaign_id);

CREATE TABLE IF NOT EXISTS community_allocations (
  id TEXT PRIMARY KEY,
  reference TEXT NOT NULL UNIQUE,
  campaign_id TEXT NOT NULL REFERENCES campaigns(id),
  amount_cents INTEGER NOT NULL CHECK (amount_cents > 0),
  status TEXT NOT NULL DEFAULT 'ALLOCATED'
    CHECK (status IN ('ALLOCATED', 'RELEASED', 'SPENT')),
  note TEXT,
  allocated_by TEXT NOT NULL,
  created_at TEXT NOT NULL,
  released_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_community_allocations_campaign ON community_allocations(campaign_id);

CREATE TABLE IF NOT EXISTS provider_prices (
  id TEXT PRIMARY KEY,
  provider_name TEXT NOT NULL,
  bundle_mb INTEGER NOT NULL CHECK (bundle_mb > 0),
  bundle_price_cents INTEGER NOT NULL CHECK (bundle_price_cents > 0),
  currency TEXT NOT NULL DEFAULT 'USD',
  source TEXT NOT NULL,
  effective_date TEXT NOT NULL,
  verified INTEGER NOT NULL DEFAULT 0 CHECK (verified IN (0, 1)),
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS community_data_purchases (
  id TEXT PRIMARY KEY,
  reference TEXT NOT NULL UNIQUE,
  allocation_id TEXT NOT NULL REFERENCES community_allocations(id),
  campaign_id TEXT NOT NULL REFERENCES campaigns(id),
  provider_price_id TEXT NOT NULL REFERENCES provider_prices(id),
  amount_cents INTEGER NOT NULL CHECK (amount_cents > 0),
  data_mb INTEGER NOT NULL CHECK (data_mb > 0),
  status TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'CONFIRMED', 'FAILED')),
  simulated INTEGER NOT NULL DEFAULT 1,
  provider_ref TEXT,
  created_at TEXT NOT NULL,
  confirmed_at TEXT
);

-- Community Learning Missions persist the short interactive activity. Lesson
-- completion and the scored assessment continue to live in their existing
-- tables so reward eligibility is decided by the normal engine.
CREATE TABLE IF NOT EXISTS mission_progress (
  learner_id TEXT NOT NULL REFERENCES learners(id) ON DELETE CASCADE,
  campaign_id TEXT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
  activity_answers TEXT NOT NULL,
  activity_score INTEGER NOT NULL CHECK (activity_score >= 0),
  activity_total INTEGER NOT NULL CHECK (activity_total > 0),
  activity_passed INTEGER NOT NULL CHECK (activity_passed IN (0, 1)),
  activity_completed_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (learner_id, campaign_id)
);

CREATE TABLE IF NOT EXISTS schema_migrations (
  id TEXT PRIMARY KEY,
  applied_at TEXT NOT NULL
);

CREATE TRIGGER IF NOT EXISTS community_ledger_no_update
BEFORE UPDATE ON community_ledger_events
BEGIN
  SELECT RAISE(ABORT, 'community_ledger_events is append-only');
END;

CREATE TRIGGER IF NOT EXISTS community_ledger_no_delete
BEFORE DELETE ON community_ledger_events
BEGIN
  SELECT RAISE(ABORT, 'community_ledger_events is append-only');
END;