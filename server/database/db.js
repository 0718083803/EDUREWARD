import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import { seedDatabase, seedExpansion } from './seed.js';
import { applyZimbabweEducationPack } from './zimbabwePack.js';
import { seedMissions } from './missionsSeed.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const schemaSql = fs.readFileSync(path.join(here, 'schema.sql'), 'utf8');

const DEFAULT_DB_PATH = path.join(here, '..', '..', 'data', 'edureward.db');

export function initSchema(db) {
  db.exec(schemaSql);
  migrateColumns(db);
}

/**
 * Safe additive migrations for databases created before the expansion.
 * SQLite supports ALTER TABLE ... ADD COLUMN without rewriting the database.
 */
function migrateColumns(db) {
  const columns = (table) => new Set(db.prepare(`PRAGMA table_info(${table})`).all().map((row) => row.name));
  const add = (table, column, definition) => {
    if (!columns(table).has(column)) {
      db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
    }
  };

  add('sponsors', 'organization_type', 'TEXT');
  add('sponsors', 'industry', 'TEXT');
  add('sponsors', 'contact_person', 'TEXT');
  add('sponsors', 'phone', 'TEXT');
  add('sponsors', 'website', 'TEXT');
  add('sponsors', 'access_code_hash', 'TEXT');
  add('sponsors', 'status', "TEXT NOT NULL DEFAULT 'APPROVED'");
  add('sponsors', 'application_id', 'TEXT');
  add('sponsors', 'approved_at', 'TEXT');
  add('sponsors', 'is_community_fund', 'INTEGER NOT NULL DEFAULT 0');

  add('learners', 'preferred_language', "TEXT NOT NULL DEFAULT 'en'");

  add('campaigns', 'subject_key', "TEXT NOT NULL DEFAULT 'MATHEMATICS'");
  add('campaigns', 'language_codes', "TEXT NOT NULL DEFAULT '[\"en\",\"sn\",\"nd\"]'");
  add('campaigns', 'funding_source', "TEXT NOT NULL DEFAULT 'CORPORATE'");
  add('campaigns', 'curriculum_reference', 'TEXT');
  add('campaigns', 'curriculum_review_status', "TEXT NOT NULL DEFAULT 'PENDING_HUMAN_REVIEW'");
  add('campaigns', 'curriculum_note', 'TEXT');
  add('campaigns', 'created_by', 'TEXT');
  add('campaigns', 'mission_key', 'TEXT');

  add('assessment_sessions', 'language', "TEXT NOT NULL DEFAULT 'en'");
  add('auth_sessions', 'demo_mode', 'INTEGER NOT NULL DEFAULT 0');

  // Community purchase idempotency: a repeated admin request (double submit,
  // retried HTTP call) must never credit a campaign's reward budget twice.
  add('community_data_purchases', 'idempotency_key', 'TEXT');
  db.exec(
    'CREATE UNIQUE INDEX IF NOT EXISTS idx_community_purchases_idempotency ' +
      'ON community_data_purchases(idempotency_key) WHERE idempotency_key IS NOT NULL;',
  );

  db.prepare(
    "INSERT OR IGNORE INTO schema_migrations (id, applied_at) VALUES ('expanded_v1', ?)",
  ).run(new Date().toISOString());
}

export function seedIfEmpty(db) {
  const row = db.prepare('SELECT COUNT(*) AS count FROM campaigns').get();
  if (row.count === 0) seedDatabase(db);
  return db;
}

export function createDb(filename = process.env.EDUREWARD_DB || DEFAULT_DB_PATH) {
  if (filename !== ':memory:') {
    fs.mkdirSync(path.dirname(filename), { recursive: true });
  }
  const db = new DatabaseSync(filename);
  db.exec('PRAGMA foreign_keys = ON;');
  if (filename !== ':memory:') {
    try {
      db.exec('PRAGMA journal_mode = WAL;');
    } catch {
      // WAL is an optimisation only; ignore if the filesystem rejects it.
    }
  }
  initSchema(db);
  seedIfEmpty(db);
  seedExpansion(db);
  seedMissions(db);
  applyZimbabweEducationPack(db);
  return db;
}

/** Serialised write transaction. BEGIN IMMEDIATE prevents concurrent writers
 *  from overspending campaign budgets across processes. */
export function withImmediateTransaction(db, fn) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = fn();
    db.exec('COMMIT');
    return result;
  } catch (error) {
    try {
      db.exec('ROLLBACK');
    } catch {
      // Transaction may already be rolled back by SQLite.
    }
    throw error;
  }
}

/** Demo reset: rebuild every table and reseed. Ledger rows are dropped with the
 *  table (trigger removal happens automatically), never mutated in place. */
export function resetDb(db) {
  const tables = db
    .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'")
    .all()
    .map((row) => row.name);
  db.exec('PRAGMA foreign_keys = OFF;');
  for (const table of tables) {
    db.exec(`DROP TABLE IF EXISTS "${table}";`);
  }
  db.exec('PRAGMA foreign_keys = ON;');
  initSchema(db);
  seedDatabase(db);
  seedExpansion(db);
  seedMissions(db);
  applyZimbabweEducationPack(db);
  return db;
}
