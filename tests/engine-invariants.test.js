import test from 'node:test';
import assert from 'node:assert/strict';
import { createDb } from '../server/database/db.js';
import { createLedgerService } from '../server/services/ledgerService.js';
import { createSimulatedProvider } from '../server/providers/simulatedProvider.js';
import { createRewardService } from '../server/services/rewardService.js';
import { createAssessmentService } from '../server/services/assessmentService.js';
import { createLearnerService } from '../server/services/learnerService.js';
import { CAMPAIGN_ID, LESSON_ID, SPONSOR_ID } from '../server/database/seed.js';
import { nowIso, uid } from '../server/utils.js';

let sequence = 0;
const next = () => (sequence += 1);

function setup(overrides = {}) {
  const db = createDb(':memory:');
  const ledger = createLedgerService(db);
  const provider = createSimulatedProvider(db);
  const rewards = createRewardService(db, provider, ledger, {
    autoReconcile: false,
    maxAttempts: 3,
    expiryMs: 30 * 60 * 1000,
    dailyLimit: 5,
    ...overrides,
  });
  return { db, ledger, provider, rewards, assessments: createAssessmentService(db, rewards) };
}

function addCampaign(db, overrides = {}) {
  const id = overrides.id || `cmp_test_${next()}`;
  db.prepare(
    `INSERT INTO campaigns
      (id, sponsor_id, title, subject, level, curriculum, topic, description, reward_label, reward_mb,
       capacity, budget_mb, pass_threshold, pre_question_count, post_question_count,
       assessment_cooldown_seconds, status, is_demo, created_at)
     VALUES (?, ?, 'Test Campaign', 'Mathematics', 'Form 3', 'ZIMSEC', 'Linear Equations', 'Test', '50 MB data',
       50, ?, ?, 60, 6, 10, 0, 'ACTIVE', 1, ?)`,
  ).run(
    id,
    SPONSOR_ID,
    overrides.capacity ?? 10,
    overrides.budgetMb ?? 500,
    nowIso(),
  );
  return id;
}

function addLearner(db, name = 'Test Learner') {
  const id = `lrn_test_${next()}`;
  const phone = `+26377${String(9000000 + next()).slice(-7)}`;
  db.prepare(
    'INSERT INTO learners (id, name, phone, verification, created_at) VALUES (?, ?, ?, ?, ?)',
  ).run(id, name, phone, 'SIMULATED', nowIso());
  return id;
}

/** Insert a passing POST attempt so the learner is legitimately eligible. */
function makeEligible(db, learnerId, campaignId = CAMPAIGN_ID) {
  const sessionId = uid('ses');
  db.prepare(
    'INSERT INTO assessment_sessions (id, learner_id, campaign_id, phase, questions, used, created_at) VALUES (?, ?, ?, ?, ?, 1, ?)',
  ).run(sessionId, learnerId, campaignId, 'POST', '[]', nowIso());
  db.prepare(
    `INSERT INTO assessment_attempts
      (id, session_id, learner_id, campaign_id, phase, score, total, percentage, passed, answers, created_at)
     VALUES (?, ?, ?, ?, 'POST', 10, 10, 100, 1, '{}', ?)`,
  ).run(uid('att'), sessionId, learnerId, campaignId, nowIso());
}

function activeReserved(db, campaignId) {
  return db
    .prepare(
      `SELECT COALESCE(SUM(amount_mb), 0) AS mb FROM reward_transactions
       WHERE campaign_id = ? AND status IN ('PENDING', 'ISSUING', 'RECONCILIATION', 'RETRY', 'MANUAL_REVIEW')`,
    )
    .get(campaignId).mb;
}

function assertLedgerMatchesTransactions(db, ledger, campaignId) {
  const totals = ledger.totals(campaignId);
  const issued = db
    .prepare("SELECT COALESCE(SUM(amount_mb), 0) AS mb FROM reward_transactions WHERE campaign_id = ? AND status = 'ISSUED'")
    .get(campaignId).mb;
  const released = db
    .prepare(
      "SELECT COALESCE(SUM(amount_mb), 0) AS mb FROM reward_transactions WHERE campaign_id = ? AND status IN ('TERMINAL_FAILURE', 'EXPIRED')",
    )
    .get(campaignId).mb;
  assert.equal(totals.issuedTotal, issued, 'issued ledger total must match ISSUED transactions');
  assert.equal(totals.reservedActive, activeReserved(db, campaignId), 'reserved ledger total must match active reservations');
  assert.equal(totals.releasedTotal, released, 'released ledger total must match released transactions');
}

test('successful reward issuance writes RESERVE and DELIVERY_CONFIRMED exactly once', () => {
  const { db, ledger, provider, rewards } = setup();
  const campaignId = addCampaign(db);
  const learnerId = addLearner(db);
  makeEligible(db, learnerId, campaignId);

  const result = rewards.claim({ learnerId, campaignId });
  assert.equal(result.duplicate, false);
  assert.equal(result.transaction.status, 'ISSUED');
  assert.equal(result.transaction.providerRecord.status, 'PROCESSED');

  const types = result.transaction.events.map((event) => event.event_type);
  assert.equal(types.filter((type) => type === 'RESERVE').length, 1);
  assert.equal(types.filter((type) => type === 'DELIVERY_CONFIRMED').length, 1);
  assert.equal(provider.listTransactions().filter((row) => row.campaign_id === campaignId).length, 1);

  const totals = ledger.totals(campaignId);
  assert.equal(totals.issuedTotal, 50);
  assert.equal(totals.reservedActive, 0);
  assertLedgerMatchesTransactions(db, ledger, campaignId);
  assert.equal(db.prepare('SELECT COUNT(*) AS c FROM reward_transactions WHERE learner_id = ?').get(learnerId).c, 1);
  db.close();
});

test('failing the post-assessment does not create a reward', () => {
  const { db, rewards, assessments } = setup();
  const learnerId = addLearner(db);
  db.prepare('UPDATE campaigns SET assessment_cooldown_seconds = 0 WHERE id = ?').run(CAMPAIGN_ID);
  db.prepare(
    'INSERT INTO lesson_completions (learner_id, lesson_id, campaign_id, completed_at) VALUES (?, ?, ?, ?)',
  ).run(learnerId, LESSON_ID, CAMPAIGN_ID, nowIso());

  const sessionId = uid('ses');
  db.prepare(
    'INSERT INTO assessment_sessions (id, learner_id, campaign_id, phase, questions, used, created_at) VALUES (?, ?, ?, ?, ?, 1, ?)',
  ).run(sessionId, learnerId, CAMPAIGN_ID, 'PRE', '[]', nowIso());
  db.prepare(
    `INSERT INTO assessment_attempts
      (id, session_id, learner_id, campaign_id, phase, score, total, percentage, passed, answers, created_at)
     VALUES (?, ?, ?, ?, 'PRE', 0, 6, 0, 0, '{}', ?)`,
  ).run(uid('att'), sessionId, learnerId, CAMPAIGN_ID, nowIso());

  const started = assessments.start({ learnerId, campaignId: CAMPAIGN_ID, phase: 'POST' });
  const answers = Object.fromEntries(started.questions.map((question) => [question.id, 999]));
  const result = assessments.submit({ learnerId, sessionId: started.sessionId, answers });

  assert.equal(result.attempt.passed, false);
  assert.equal(result.attempt.score, 0);
  assert.equal(result.reward, null);
  assert.equal(
    db.prepare('SELECT COUNT(*) AS c FROM reward_transactions WHERE learner_id = ?').get(learnerId).c,
    0,
  );
  db.close();
});

test('passing post-assessment issues a reward and a repeat claim returns the same transaction', () => {
  const { db, rewards, assessments } = setup();
  const learnerId = addLearner(db);
  db.prepare('UPDATE campaigns SET assessment_cooldown_seconds = 0 WHERE id = ?').run(CAMPAIGN_ID);
  db.prepare(
    'INSERT INTO lesson_completions (learner_id, lesson_id, campaign_id, completed_at) VALUES (?, ?, ?, ?)',
  ).run(learnerId, LESSON_ID, CAMPAIGN_ID, nowIso());

  const sessionId = uid('ses');
  db.prepare(
    'INSERT INTO assessment_sessions (id, learner_id, campaign_id, phase, questions, used, created_at) VALUES (?, ?, ?, ?, ?, 1, ?)',
  ).run(sessionId, learnerId, CAMPAIGN_ID, 'PRE', '[]', nowIso());
  db.prepare(
    `INSERT INTO assessment_attempts
      (id, session_id, learner_id, campaign_id, phase, score, total, percentage, passed, answers, created_at)
     VALUES (?, ?, ?, ?, 'PRE', 3, 6, 50, 0, '{}', ?)`,
  ).run(uid('att'), sessionId, learnerId, CAMPAIGN_ID, nowIso());

  const started = assessments.start({ learnerId, campaignId: CAMPAIGN_ID, phase: 'POST' });
  const stored = JSON.parse(
    db.prepare('SELECT questions FROM assessment_sessions WHERE id = ?').get(started.sessionId).questions,
  );
  const answers = Object.fromEntries(stored.map((question) => [question.id, question.correctIndex]));
  const result = assessments.submit({ learnerId, sessionId: started.sessionId, answers });

  assert.equal(result.attempt.passed, true);
  assert.equal(result.attempt.percentage, 100);
  assert.equal(result.reward.status, 'ISSUED');
  assert.equal(result.rewardDuplicate, false);

  const repeat = rewards.claim({ learnerId, campaignId: CAMPAIGN_ID });
  assert.equal(repeat.duplicate, true);
  assert.equal(repeat.transaction.id, result.reward.id);
  assert.equal(db.prepare('SELECT COUNT(*) AS c FROM reward_transactions WHERE learner_id = ?').get(learnerId).c, 1);
  db.close();
});

test('campaign budget exhaustion rejects the second claim without creating a transaction', () => {
  const { db, rewards } = setup();
  const campaignId = addCampaign(db, { budgetMb: 50 });
  const first = addLearner(db);
  const second = addLearner(db);
  makeEligible(db, first, campaignId);
  makeEligible(db, second, campaignId);

  assert.equal(rewards.claim({ learnerId: first, campaignId }).transaction.status, 'ISSUED');
  assert.throws(
    () => rewards.claim({ learnerId: second, campaignId }),
    (error) => error.code === 'BUDGET_EXHAUSTED',
  );
  assert.equal(
    db.prepare('SELECT COUNT(*) AS c FROM reward_transactions WHERE learner_id = ?').get(second).c,
    0,
  );
  db.close();
});

test('campaign capacity exhaustion rejects the claim that would exceed capacity', () => {
  const { db, rewards } = setup();
  const campaignId = addCampaign(db, { capacity: 1, budgetMb: 500 });
  const first = addLearner(db);
  const second = addLearner(db);
  makeEligible(db, first, campaignId);
  makeEligible(db, second, campaignId);

  assert.equal(rewards.claim({ learnerId: first, campaignId }).transaction.status, 'ISSUED');
  assert.throws(
    () => rewards.claim({ learnerId: second, campaignId }),
    (error) => error.code === 'CAPACITY_EXHAUSTED',
  );
  db.close();
});

test('timeout before delivery enters reconciliation, then retry with the same key succeeds', () => {
  const { db, provider, rewards } = setup();
  const campaignId = addCampaign(db);
  const learnerId = addLearner(db);
  makeEligible(db, learnerId, campaignId);
  provider.setMode('TIMEOUT_BEFORE');

  const claim = rewards.claim({ learnerId, campaignId });
  assert.equal(claim.transaction.status, 'RECONCILIATION');
  const key = claim.transaction.idempotencyKey;

  const reconciled = rewards.reconcile(claim.transaction.id);
  assert.equal(reconciled.status, 'RETRY');

  provider.setMode('NORMAL');
  const retried = rewards.retry(claim.transaction.id);
  assert.equal(retried.status, 'ISSUED');
  assert.equal(retried.idempotencyKey, key);
  assert.equal(provider.listTransactions().filter((row) => row.campaign_id === campaignId).length, 1);
  assert.equal(retried.events.filter((event) => event.event_type === 'ISSUE_ATTEMPT').length, 2);
  db.close();
});

test('timeout after delivery reconciles to ISSUED without sending a duplicate', () => {
  const { db, provider, rewards } = setup();
  const campaignId = addCampaign(db);
  const learnerId = addLearner(db);
  makeEligible(db, learnerId, campaignId);
  provider.setMode('TIMEOUT_AFTER');

  const claim = rewards.claim({ learnerId, campaignId });
  assert.equal(claim.transaction.status, 'RECONCILIATION');
  assert.equal(provider.listTransactions().filter((row) => row.campaign_id === campaignId).length, 1);

  const reconciled = rewards.reconcile(claim.transaction.id);
  assert.equal(reconciled.status, 'ISSUED');
  assert.equal(reconciled.attemptCount, 1);
  assert.equal(provider.listTransactions().filter((row) => row.campaign_id === campaignId).length, 1);
  assert.equal(
    reconciled.events.filter((event) => event.event_type === 'DELIVERY_CONFIRMED').length,
    1,
  );
  assert.equal(
    reconciled.events.filter((event) => event.event_type === 'ISSUE_ATTEMPT').length,
    1,
  );
  db.close();
});

test('reconciliation finds an already-delivered provider record and never re-issues', () => {
  const { db, provider, rewards } = setup();
  const campaignId = addCampaign(db);
  const learnerId = addLearner(db);
  makeEligible(db, learnerId, campaignId);
  provider.setMode('TIMEOUT_AFTER');
  const claim = rewards.claim({ learnerId, campaignId });

  const before = provider.listTransactions().find((row) => row.campaign_id === campaignId);
  const reconciled = rewards.reconcile(claim.transaction.id);
  const after = provider.listTransactions().find((row) => row.campaign_id === campaignId);
  assert.equal(reconciled.status, 'ISSUED');
  assert.equal(after.request_key, before.request_key);
  assert.equal(after.provider_ref, before.provider_ref);
  assert.equal(provider.listTransactions().filter((row) => row.campaign_id === campaignId).length, 1);
  db.close();
});

test('retry reuses the logical transaction and idempotency key', () => {
  const { db, provider, rewards } = setup();
  const campaignId = addCampaign(db);
  const learnerId = addLearner(db);
  makeEligible(db, learnerId, campaignId);
  provider.setMode('TIMEOUT_BEFORE');
  const claim = rewards.claim({ learnerId, campaignId });
  const key = claim.transaction.idempotencyKey;
  rewards.reconcile(claim.transaction.id);

  provider.setMode('TIMEOUT_AFTER');
  const retried = rewards.retry(claim.transaction.id);
  assert.equal(retried.idempotencyKey, key);
  assert.equal(retried.attemptCount, 2);
  assert.equal(db.prepare('SELECT COUNT(*) AS c FROM reward_transactions WHERE learner_id = ?').get(learnerId).c, 1);
  db.close();
});

test('retry exhaustion leaves the transaction in MANUAL_REVIEW with budget reserved', () => {
  const { db, ledger, provider, rewards } = setup();
  const campaignId = addCampaign(db);
  const learnerId = addLearner(db);
  makeEligible(db, learnerId, campaignId);
  provider.setMode('TIMEOUT_BEFORE');

  let txn = rewards.claim({ learnerId, campaignId }).transaction;
  assert.equal(txn.status, 'RECONCILIATION');

  txn = rewards.reconcile(txn.id);
  assert.equal(txn.status, 'RETRY');
  txn = rewards.retry(txn.id);
  assert.equal(txn.status, 'RECONCILIATION');
  txn = rewards.reconcile(txn.id);
  assert.equal(txn.status, 'RETRY');
  txn = rewards.retry(txn.id);
  assert.equal(txn.status, 'RECONCILIATION');
  txn = rewards.reconcile(txn.id);

  assert.equal(txn.status, 'MANUAL_REVIEW');
  assert.equal(txn.attemptCount, 3);
  assert.equal(ledger.totals(campaignId).reservedActive, 50);
  assert.equal(
    txn.events.filter((event) => event.event_type === 'MANUAL_REVIEW').length,
    1,
  );
  assertLedgerMatchesTransactions(db, ledger, campaignId);
  db.close();
});

test('confirmed terminal failure releases the reserved budget', () => {
  const { db, ledger, provider, rewards } = setup();
  const campaignId = addCampaign(db);
  const learnerId = addLearner(db);
  makeEligible(db, learnerId, campaignId);
  provider.setMode('HARD_REJECT');

  const claim = rewards.claim({ learnerId, campaignId });
  assert.equal(claim.transaction.status, 'TERMINAL_FAILURE');
  const totals = ledger.totals(campaignId);
  assert.equal(totals.reservedActive, 0);
  assert.equal(totals.releasedTotal, 50);
  assert.equal(totals.issuedTotal, 0);
  assert.equal(totals.reservedTotal - totals.releasedTotal - totals.issuedTotal, 0);
  assertLedgerMatchesTransactions(db, ledger, campaignId);
  db.close();
});

test('expired transaction releases its reservation exactly once', () => {
  const { db, ledger, provider, rewards } = setup();
  const campaignId = addCampaign(db);
  const learnerId = addLearner(db);
  makeEligible(db, learnerId, campaignId);
  provider.setMode('TIMEOUT_AFTER');
  const claim = rewards.claim({ learnerId, campaignId });
  assert.equal(claim.transaction.status, 'RECONCILIATION');

  const expired = rewards.expireTransaction(claim.transaction.id);
  assert.equal(expired.status, 'EXPIRED');
  const totals = ledger.totals(campaignId);
  assert.equal(totals.reservedActive, 0);
  assert.equal(totals.releasedTotal, 50);
  assert.equal(
    expired.events.filter((event) => event.event_type === 'RELEASE').length,
    1,
  );
  assertLedgerMatchesTransactions(db, ledger, campaignId);
  db.close();
});

test('unresolved reconciliation retains the reservation and never releases it', () => {
  const { db, ledger, provider, rewards } = setup();
  const campaignId = addCampaign(db);
  const learnerId = addLearner(db);
  makeEligible(db, learnerId, campaignId);
  provider.setMode('TIMEOUT_AFTER');
  const claim = rewards.claim({ learnerId, campaignId });

  const totals = ledger.totals(campaignId);
  assert.equal(claim.transaction.status, 'RECONCILIATION');
  assert.equal(totals.reservedActive, 50);
  assert.equal(totals.releasedTotal, 0);
  assert.equal(
    claim.transaction.events.filter((event) => event.event_type === 'RELEASE').length,
    0,
  );
  db.close();
});

test('ledger totals reconcile with transaction records across mixed outcomes', () => {
  const { db, ledger, provider, rewards } = setup();
  const campaignId = addCampaign(db, { budgetMb: 500, capacity: 10 });

  const issuedLearner = addLearner(db);
  const manualLearner = addLearner(db);
  const terminalLearner = addLearner(db);
  const expiredLearner = addLearner(db);
  for (const learner of [issuedLearner, manualLearner, terminalLearner, expiredLearner]) {
    makeEligible(db, learner, campaignId);
  }

  rewards.claim({ learnerId: issuedLearner, campaignId });

  provider.setMode('TIMEOUT_BEFORE');
  let manualTxn = rewards.claim({ learnerId: manualLearner, campaignId }).transaction;
  manualTxn = rewards.reconcile(manualTxn.id);
  manualTxn = rewards.retry(manualTxn.id);
  manualTxn = rewards.reconcile(manualTxn.id);
  manualTxn = rewards.retry(manualTxn.id);
  manualTxn = rewards.reconcile(manualTxn.id);
  assert.equal(manualTxn.status, 'MANUAL_REVIEW');

  provider.setMode('HARD_REJECT');
  assert.equal(rewards.claim({ learnerId: terminalLearner, campaignId }).transaction.status, 'TERMINAL_FAILURE');

  provider.setMode('TIMEOUT_AFTER');
  const expiredTxn = rewards.claim({ learnerId: expiredLearner, campaignId }).transaction;
  rewards.expireTransaction(expiredTxn.id);

  assertLedgerMatchesTransactions(db, ledger, campaignId);
  const totals = ledger.totals(campaignId);
  assert.equal(totals.issuedTotal, 50);
  assert.equal(totals.reservedActive, 50);
  assert.equal(totals.releasedTotal, 100);
  assert.equal(totals.reservedTotal, 200);
  db.close();
});

test('ledger rows are append-only at the database layer', () => {
  const { db, rewards } = setup();
  const campaignId = addCampaign(db);
  const learnerId = addLearner(db);
  makeEligible(db, learnerId, campaignId);
  const txn = rewards.claim({ learnerId, campaignId }).transaction;
  const eventId = txn.events[0].id;

  assert.throws(
    () => db.prepare('UPDATE ledger_events SET note = ? WHERE id = ?').run('rewritten', eventId),
    /append-only/,
  );
  assert.throws(() => db.prepare('DELETE FROM ledger_events WHERE id = ?').run(eventId), /append-only/);
  db.close();
});

test('phone normalisation prevents duplicate identities across local and international formats', () => {
  const { db } = setup();
  const learners = createLearnerService(db);
  const first = learners.login({ name: 'Format One', phone: '0779999999' });
  const second = learners.login({ name: 'Format Alias', phone: '+263779999999' });
  const third = learners.login({ name: 'Format Spaces', phone: '077 999 9999' });

  assert.equal(first.returning, false);
  assert.equal(second.returning, true);
  assert.equal(third.returning, true);
  assert.equal(second.learner.id, first.learner.id);
  assert.equal(third.learner.id, first.learner.id);
  assert.throws(() => learners.login({ name: 'Bad Phone', phone: '12345' }), /valid Zimbabwe mobile/i);
  db.close();
});
