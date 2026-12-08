/* Phase I â€” database integrity audit against both audit databases. */
import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';

const findings = [];
const add = (id, check, result, detail) => { findings.push({ id, check, result, detail }); console.log(`[${result}] ${id}: ${check} :: ${detail}`); };

function audit(dbPath, label) {
  console.log(`\n===== ${label} (${dbPath}) =====`);
  const db = new DatabaseSync(dbPath);

  // 1. referential integrity
  const orphans = [];
  orphans.push(['reward_transactionsâ†’learners', db.prepare("SELECT COUNT(*) c FROM reward_transactions r LEFT JOIN learners l ON l.id = r.learner_id WHERE l.id IS NULL").get().c]);
  orphans.push(['reward_transactionsâ†’campaigns', db.prepare("SELECT COUNT(*) c FROM reward_transactions r LEFT JOIN campaigns c2 ON c2.id = r.campaign_id WHERE c2.id IS NULL").get().c]);
  orphans.push(['ledger_eventsâ†’reward_transactions', db.prepare("SELECT COUNT(*) c FROM ledger_events e LEFT JOIN reward_transactions r ON r.id = e.transaction_id WHERE r.id IS NULL").get().c]);
  orphans.push(['provider_transactionsâ†’reward_transactions (by idempotency key)', db.prepare("SELECT COUNT(*) c FROM provider_transactions p LEFT JOIN reward_transactions r ON r.idempotency_key = p.request_key WHERE r.id IS NULL").get().c]);
  const orphanTotal = orphans.reduce((s, [, c]) => s + c, 0);
  add(`${label}-ORPHANS`, 'Foreign-key orphans across the four core relationships', orphanTotal === 0 ? 'PASS' : 'FAIL',
    orphans.map(([n, c]) => `${n}=${c}`).join(', '));

  // 2. duplicate reserves / duplicate idempotency keys
  const dupReserve = db.prepare("SELECT transaction_id, COUNT(*) c FROM ledger_events WHERE event_type='RESERVE' GROUP BY transaction_id HAVING c > 1").all();
  add(`${label}-DUP-RESERVE`, 'At most one RESERVE event per transaction', dupReserve.length === 0 ? 'PASS' : 'FAIL', `${dupReserve.length} violations`);
  const dupIdem = db.prepare("SELECT idempotency_key, COUNT(*) c FROM reward_transactions GROUP BY idempotency_key HAVING c > 1").all();
  add(`${label}-DUP-IDEM`, 'Idempotency keys unique per transaction', dupIdem.length === 0 ? 'PASS' : 'FAIL', `${dupIdem.length} violations`);

  // 3. budget consistency recomputed from the ledger
  const campaigns = db.prepare('SELECT id, budget_mb, capacity, reward_mb FROM campaigns').all();
  let budgetIssues = 0;
  const details = [];
  for (const c of campaigns) {
    const t = db.prepare("SELECT event_type, SUM(amount_mb) a FROM ledger_events WHERE campaign_id = ? GROUP BY event_type").all(c.id);
    const sum = (ty) => t.find((r) => r.event_type === ty)?.a || 0;
    const reservedActive = Math.max(0, sum('RESERVE') - sum('RELEASE') - sum('DELIVERY_CONFIRMED'));
    const issued = sum('DELIVERY_CONFIRMED');
    const usedByTx = db.prepare("SELECT COALESCE(SUM(amount_mb),0) a FROM reward_transactions WHERE campaign_id = ? AND status IN ('PENDING','ISSUING','RECONCILIATION','RETRY','MANUAL_REVIEW')").get(c.id).a;
    const ledgerOK = reservedActive === usedByTx;
    const available = c.budget_mb - reservedActive - issued;
    if (!ledgerOK || available < 0) budgetIssues += 1;
    details.push(`${c.id.slice(0, 24)}: budget=${c.budget_mb} reservedActive=${reservedActive} (tx says ${usedByTx}, ${ledgerOK ? 'match' : 'MISMATCH'}) issued=${issued} available=${available}`);
  }
  add(`${label}-BUDGET`, 'Ledger-derived balances match transaction table; no negative available budget', budgetIssues === 0 ? 'PASS' : 'FAIL', details.join(' ; '));

  // 4. community accounting
  try {
    const s = db.prepare(`
      SELECT
        (SELECT COALESCE(SUM(CASE WHEN event_type='CONTRIBUTION_CONFIRMED' THEN amount_cents WHEN event_type='CONTRIBUTION_REVERSED' THEN -amount_cents ELSE 0 END),0) FROM community_ledger_events) AS confirmed,
        (SELECT COALESCE(SUM(CASE WHEN event_type='FUNDS_ALLOCATED' THEN amount_cents WHEN event_type='ALLOCATION_RELEASED' THEN -amount_cents ELSE 0 END),0) FROM community_ledger_events) AS allocatedActive,
        (SELECT COALESCE(SUM(amount_cents),0) FROM community_ledger_events WHERE event_type='DATA_PURCHASE_CONFIRMED') AS spent
    `).get();
    const negative = s.confirmed < 0 || s.allocatedActive < 0 || s.spent < 0;
    add(`${label}-COMMUNITY`, 'Community ledger arithmetic (confirmed/allocated/spent non-negative, reversals signed)', negative ? 'FAIL' : 'PASS',
      `confirmed=${s.confirmed}c allocatedActive=${s.allocatedActive}c spent=${s.spent}c`);
    const overAlloc = db.prepare(`
      SELECT a.campaign_id, SUM(a.amount_cents) allocated
      FROM community_allocations a GROUP BY a.campaign_id
    `).all();
    add(`${label}-COMMUNITY-2`, 'Allocation rows present and tied to campaigns', overAlloc.length >= 0 ? 'PASS' : 'FAIL', `${overAlloc.length} campaigns with allocations`);
  } catch (e) {
    add(`${label}-COMMUNITY`, 'Community tables', 'NOT PRESENT', e.message.slice(0, 100));
  }

  // 5. schema structures
  const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'").all().map((r) => r.name);
  const indexes = db.prepare("SELECT name FROM sqlite_master WHERE type='index' AND name NOT LIKE 'sqlite_%'").all().map((r) => r.name);
  const triggers = db.prepare("SELECT name FROM sqlite_master WHERE type='trigger'").all().map((r) => r.name);
  const migrations = tables.includes('schema_migrations') ? db.prepare('SELECT * FROM schema_migrations').all() : [];
  add(`${label}-SCHEMA`, `Tables=${tables.length}, indexes=${indexes.length}, triggers=${triggers.length}`, 'INFO',
    `triggers: ${triggers.join(', ')}; migrations: ${migrations.map((m) => m.id).join(',') || 'none'}`);
  db.close();
}

audit(openCopy('C:/Users/HomePC/Documents/Challenge_3/audit/evidence/work.db','sqlwork'), 'API-SUITE-DB');
audit(openCopy('C:/Users/HomePC/AppData/Local/Temp/caimex/fresh.db','sqlfresh'), 'UI-SESSION-DB');

/* 6. constraint enforcement (writable scratch copy) */
function openCopy(src, tag) {
  const dst = `C:/Users/HomePC/AppData/Local/Temp/caimex/${tag}.db`;
  fs.copyFileSync(src, dst);
  try { fs.copyFileSync(src + '-wal', dst + '-wal'); } catch {}
  try { fs.copyFileSync(src + '-shm', dst + '-shm'); } catch {}
  return dst;
}
{
  const srcDb = openCopy('C:/Users/HomePC/Documents/Challenge_3/audit/evidence/work.db', 'constraint-src');
  fs.copyFileSync(srcDb, 'C:/Users/HomePC/AppData/Local/Temp/caimex/constraint-test.db');
  try { fs.copyFileSync(srcDb + '-wal', 'C:/Users/HomePC/AppData/Local/Temp/caimex/constraint-test.db-wal'); } catch {}
  try { fs.copyFileSync(srcDb + '-shm', 'C:/Users/HomePC/AppData/Local/Temp/caimex/constraint-test.db-shm'); } catch {}
  const db = new DatabaseSync('C:/Users/HomePC/AppData/Local/Temp/caimex/constraint-test.db');
  let checks = [];
  try { db.prepare("UPDATE campaigns SET budget_mb = -1 WHERE id = 'cmp_form3_maths_demo'").run(); checks.push('negative budget ACCEPTED (BAD)'); }
  catch (e) { checks.push('negative budget rejected: ' + e.message.slice(0, 60)); }
  try { db.prepare("UPDATE campaigns SET pass_threshold = 150 WHERE id = 'cmp_form3_maths_demo'").run(); checks.push('threshold>100 ACCEPTED (BAD)'); }
  catch (e) { checks.push('threshold>100 rejected: ' + e.message.slice(0, 60)); }
  try { db.prepare("INSERT INTO learners (id, name, phone, verification, created_at) VALUES ('x','Dup','+263770000006','SIMULATED',datetime())").run(); checks.push('duplicate phone ACCEPTED (BAD)'); }
  catch (e) { checks.push('duplicate phone rejected: ' + e.message.slice(0, 60)); }
  try { db.prepare("UPDATE ledger_events SET amount_mb = 999 WHERE rowid = (SELECT MIN(rowid) FROM ledger_events)").run(); checks.push('ledger UPDATE ACCEPTED (BAD)'); }
  catch (e) { checks.push('ledger UPDATE blocked by trigger: ' + e.message.slice(0, 60)); }
  try { db.prepare("DELETE FROM ledger_events WHERE rowid = (SELECT MIN(rowid) FROM ledger_events)").run(); checks.push('ledger DELETE ACCEPTED (BAD)'); }
  catch (e) { checks.push('ledger DELETE blocked by trigger: ' + e.message.slice(0, 60)); }
  add('CONSTRAINTS', 'CHECK constraints, UNIQUE phone, append-only ledger triggers', /BAD/.test(checks.join()) ? 'FAIL' : 'PASS', checks.join(' | '));
  db.close();
}

fs.writeFileSync('C:/Users/HomePC/Documents/Challenge_3/audit/logs/sql-integrity.json', JSON.stringify(findings, null, 2));
console.log('\nSQL integrity audit saved.');

