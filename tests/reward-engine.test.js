import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createDb } from '../server/database/db.js';
import { createSimulatedProvider } from '../server/providers/simulatedProvider.js';
import { createLedgerService } from '../server/services/ledgerService.js';
import { createRewardService } from '../server/services/rewardService.js';
import { createCampaignService } from '../server/services/campaignService.js';
import { createAssessmentService } from '../server/services/assessmentService.js';
import { nowIso, uid } from '../server/utils.js';

const CAMPAIGN_ID = 'cmp_form3_maths_demo';

function setup(engineOptions = {}) {
  const db = createDb(':memory:');
  const provider = createSimulatedProvider(db);
  const ledger = createLedgerService(db);
  const rewards = createRewardService(db, provider, ledger, {
    autoReconcile: false,
    ...engineOptions,
  });
  const campaigns = createCampaignService(db, ledger);
  const assessments = createAssessmentService(db, rewards);
  return { db, provider, ledger, rewards, campaigns, assessments };
}

let phoneCounter = 100;
function makeEligible(db, name = 'Test Learner') {
  const id = uid('lrn');
  const phone = `+2637799${String(phoneCounter++).padStart(5, '0')}`;
  db.prepare('INSERT INTO learners (id, name, phone, verification, created_at) VALUES (?, ?, ?, ?, ?)').run(
    id,
    name,
    phone,
    'SIMULATED',
    nowIso(),
  );
  const sessionId = uid('ses');
  db.prepare(
    "INSERT INTO assessment_sessions (id, learner_id, campaign_id, phase, questions, used, created_at) VALUES (?, ?, ?, 'POST', '[]', 1, ?)",
  ).run(sessionId, id, CAMPAIGN_ID, nowIso());
  db.prepare(
    `INSERT INTO assessment_attempts (id, session_id, learner_id, campaign_id, phase, score, total, percentage, passed, answers, created_at)
     VALUES (?, ?, ?, ?, 'POST', 10, 10, 100, 1, '{}', ?)`,
  ).run(uid('att'), sessionId, id, CAMPAIGN_ID, nowIso());
  return { id, phone };
}

const available = (services) => services.campaigns.summary(CAMPAIGN_ID).budget.availableMb;
const txCount = (db, learnerId) =>
  db.prepare('SELECT COUNT(*) AS c FROM reward_transactions WHERE learner_id = ?').get(learnerId).c;
const events = (db, txId, type) =>
  db.prepare('SELECT COUNT(*) AS c FROM ledger_events WHERE transaction_id = ? AND event_type = ?').get(txId, type).c;

describe('assessment scoring and eligibility', () => {
  it('scores the post-assessment on the server and denies the reward on failure', () => {
    const services = setup();
    const { db, assessments } = services;
    const learner = makeEligible(db);
    db.prepare('DELETE FROM reward_transactions WHERE learner_id = ?').run(learner.id);
    db.prepare('DELETE FROM assessment_attempts WHERE learner_id = ?').run(learner.id);
    db.prepare(
      "INSERT INTO assessment_sessions (id, learner_id, campaign_id, phase, questions, used, created_at) VALUES (?, ?, ?, 'PRE', '[]', 1, ?)",
    ).run(uid('ses'), learner.id, CAMPAIGN_ID, nowIso());
    db.prepare(
      `INSERT INTO assessment_attempts (id, session_id, learner_id, campaign_id, phase, score, total, percentage, passed, answers, created_at)
       SELECT ?, id, ?, ?, 'PRE', 1, 6, 16.7, 0, '{}', ? FROM assessment_sessions WHERE learner_id = ? AND phase = 'PRE'`,
    ).run(uid('att'), learner.id, CAMPAIGN_ID, nowIso(), learner.id);
    db.prepare(
      "INSERT INTO lessons (id, campaign_id, title, objectives, content, estimated_minutes, created_at) VALUES ('lsn_t', ?, 't', '[]', '[]', 1, ?)",
    ).run(CAMPAIGN_ID, nowIso());
    db.prepare(
      "INSERT INTO lesson_completions (learner_id, lesson_id, campaign_id, completed_at) VALUES (?, 'lsn_t', ?, ?)",
    ).run(learner.id, CAMPAIGN_ID, nowIso());

    const assessment = assessments.start({ learnerId: learner.id, campaignId: CAMPAIGN_ID, phase: 'POST' });
    const stored = JSON.parse(
      db.prepare('SELECT questions FROM assessment_sessions WHERE id = ?').get(assessment.sessionId).questions,
    );
    const wrongAnswers = Object.fromEntries(
      stored.map((question) => [question.id, (question.correctIndex + 1) % question.options.length]),
    );

    // A client-supplied score is ignored: only the stored session answers count.
    const result = assessments.submit({
      learnerId: learner.id,
      sessionId: assessment.sessionId,
      answers: { ...wrongAnswers, score: 10, passed: true },
    });

    assert.equal(result.attempt.score, 0);
    assert.equal(result.attempt.passed, false);
    assert.equal(result.reward, null);
    assert.equal(txCount(db, learner.id), 0);
  });

  it('awards eligibility from the post-assessment even when the pre-assessment was failed', () => {
    const { db, rewards } = setup();
    // Seeded learner lrn_nyasha has a failed pre-assessment and a passed post-assessment, no transaction.
    const pre = db
      .prepare("SELECT passed FROM assessment_attempts WHERE learner_id = 'lrn_nyasha' AND phase = 'PRE'")
      .get();
    assert.equal(pre.passed, 0);
    const claim = rewards.claim({ learnerId: 'lrn_nyasha', campaignId: CAMPAIGN_ID });
    assert.equal(claim.transaction.status, 'ISSUED');
  });
});

describe('successful issuance, duplicates and limits', () => {
  it('issues a reward once, records the full ledger and updates campaign totals', () => {
    const services = setup();
    const { db, rewards, campaigns, ledger } = services;
    const before = campaigns.summary(CAMPAIGN_ID);
    const claim = rewards.claim({ learnerId: 'lrn_nyasha', campaignId: CAMPAIGN_ID });

    assert.equal(claim.duplicate, false);
    assert.equal(claim.transaction.status, 'ISSUED');
    assert.equal(claim.transaction.amountMb, 50);
    assert.ok(claim.transaction.providerRef);
    assert.equal(claim.transaction.attemptCount, 1);
    assert.equal(events(db, claim.transaction.id, 'RESERVE'), 1);
    assert.equal(events(db, claim.transaction.id, 'ISSUE_ATTEMPT'), 1);
    assert.equal(events(db, claim.transaction.id, 'DELIVERY_CONFIRMED'), 1);

    const after = campaigns.summary(CAMPAIGN_ID);
    assert.equal(after.budget.issuedMb, before.budget.issuedMb + 50);
    assert.equal(after.budget.availableMb, before.budget.availableMb - 50);
    assert.equal(after.stats.successfulLearners, before.stats.successfulLearners + 1);

    const providerRows = db
      .prepare('SELECT COUNT(*) AS c FROM provider_transactions WHERE request_key = ?')
      .get(claim.transaction.idempotencyKey).c;
    assert.equal(providerRows, 1);
    assert.equal(ledger.totals(CAMPAIGN_ID).issuedTotal, after.budget.issuedMb);
  });

  it('rejects a duplicate claim without creating or issuing a second reward', () => {
    const services = setup();
    const { db, rewards } = services;
    const first = rewards.claim({ learnerId: 'lrn_nyasha', campaignId: CAMPAIGN_ID });
    const second = rewards.claim({ learnerId: 'lrn_nyasha', campaignId: CAMPAIGN_ID });

    assert.equal(second.duplicate, true);
    assert.equal(second.transaction.id, first.transaction.id);
    assert.equal(txCount(db, 'lrn_nyasha'), 1);
    assert.equal(events(db, first.transaction.id, 'RESERVE'), 1);
    assert.equal(events(db, first.transaction.id, 'ISSUE_ATTEMPT'), 1);
    assert.equal(
      db.prepare('SELECT COUNT(*) AS c FROM provider_transactions WHERE learner_id = ?').get('lrn_nyasha').c,
      1,
    );
  });

  it('blocks a claim when the campaign budget cannot fund it', () => {
    const services = setup();
    const { db, rewards } = services;
    // Seeded state uses 250 MB (100 reserved + 150 issued); leave 60 MB, enough for one 50 MB reward.
    db.prepare('UPDATE campaigns SET budget_mb = 310 WHERE id = ?').run(CAMPAIGN_ID);
    const firstLearner = makeEligible(db, 'Budget One');
    const secondLearner = makeEligible(db, 'Budget Two');

    const first = rewards.claim({ learnerId: firstLearner.id, campaignId: CAMPAIGN_ID });
    assert.equal(first.transaction.status, 'ISSUED');
    assert.equal(available(services), 10);

    assert.throws(
      () => rewards.claim({ learnerId: secondLearner.id, campaignId: CAMPAIGN_ID }),
      (error) => error.code === 'BUDGET_EXHAUSTED' && error.status === 409,
    );
    assert.equal(txCount(db, secondLearner.id), 0);
  });

  it('blocks a claim when campaign capacity is exhausted', () => {
    const services = setup();
    const { db, rewards } = services;
    // Seed data already occupies 5 capacity places.
    db.prepare('UPDATE campaigns SET capacity = 6 WHERE id = ?').run(CAMPAIGN_ID);
    const sixth = makeEligible(db, 'Capacity Six');
    const seventh = makeEligible(db, 'Capacity Seven');

    const claim = rewards.claim({ learnerId: sixth.id, campaignId: CAMPAIGN_ID });
    assert.equal(claim.transaction.status, 'ISSUED');

    assert.throws(
      () => rewards.claim({ learnerId: seventh.id, campaignId: CAMPAIGN_ID }),
      (error) => error.code === 'CAPACITY_EXHAUSTED',
    );
    assert.equal(txCount(db, seventh.id), 0);
  });
});

describe('provider failure modes and reconciliation', () => {
  it('timeout before delivery enters reconciliation and retains budget', () => {
    const services = setup();
    const { db, provider, rewards, ledger } = services;
    provider.setMode('TIMEOUT_BEFORE');
    const before = ledger.totals(CAMPAIGN_ID);
    const learner = makeEligible(db);

    const claim = rewards.claim({ learnerId: learner.id, campaignId: CAMPAIGN_ID });
    assert.equal(claim.transaction.status, 'RECONCILIATION');
    assert.equal(events(db, claim.transaction.id, 'DELIVERY_CONFIRMED'), 0);
    assert.equal(events(db, claim.transaction.id, 'RELEASE'), 0);

    const after = ledger.totals(CAMPAIGN_ID);
    assert.equal(after.reservedActive, before.reservedActive + 50);
    assert.equal(after.issuedTotal, before.issuedTotal);
    assert.equal(
      db.prepare('SELECT COUNT(*) AS c FROM provider_transactions WHERE learner_id = ?').get(learner.id).c,
      0,
    );
  });

  it('timeout after delivery is confirmed by reconciliation without re-issuing', () => {
    const services = setup();
    const { db, provider, rewards, ledger } = services;
    provider.setMode('TIMEOUT_AFTER');
    const learner = makeEligible(db);

    const claim = rewards.claim({ learnerId: learner.id, campaignId: CAMPAIGN_ID });
    assert.equal(claim.transaction.status, 'RECONCILIATION');
    const providerRow = db
      .prepare('SELECT * FROM provider_transactions WHERE request_key = ?')
      .get(claim.transaction.idempotencyKey);
    assert.equal(providerRow.status, 'PROCESSED');

    const reconciled = rewards.reconcile(claim.transaction.id);
    assert.equal(reconciled.status, 'ISSUED');
    assert.equal(reconciled.providerRef, providerRow.provider_ref);
    assert.equal(events(db, claim.transaction.id, 'ISSUE_ATTEMPT'), 1);
    assert.equal(events(db, claim.transaction.id, 'DELIVERY_CONFIRMED'), 1);
    assert.equal(
      db.prepare('SELECT COUNT(*) AS c FROM provider_transactions WHERE learner_id = ?').get(learner.id).c,
      1,
    );
    assert.equal(ledger.totals(CAMPAIGN_ID).reservedActive, 100);
  });

  it('timeout before delivery retries with the same idempotency key', () => {
    const services = setup();
    const { db, provider, rewards } = services;
    provider.setMode('TIMEOUT_BEFORE');
    const learner = makeEligible(db);
    const claim = rewards.claim({ learnerId: learner.id, campaignId: CAMPAIGN_ID });
    const originalKey = claim.transaction.idempotencyKey;

    const afterReconcile = rewards.reconcile(claim.transaction.id);
    assert.equal(afterReconcile.status, 'RETRY');

    provider.setMode('NORMAL');
    const retried = rewards.retry(claim.transaction.id);
    assert.equal(retried.status, 'ISSUED');
    assert.equal(retried.idempotencyKey, originalKey);
    assert.equal(retried.id, claim.transaction.id);
    assert.equal(retried.attemptCount, 2);

    const providerRow = db
      .prepare('SELECT * FROM provider_transactions WHERE request_key = ?')
      .get(originalKey);
    assert.equal(providerRow.status, 'PROCESSED');
    assert.equal(events(db, claim.transaction.id, 'ISSUE_ATTEMPT'), 2);
  });

  it('exhausted retries move to manual review and retain the reservation', () => {
    const services = setup();
    const { db, provider, rewards, ledger } = services;
    provider.setMode('TIMEOUT_BEFORE');
    const learner = makeEligible(db);
    const claim = rewards.claim({ learnerId: learner.id, campaignId: CAMPAIGN_ID });

    assert.equal(claim.transaction.status, 'RECONCILIATION');
    assert.equal(rewards.reconcile(claim.transaction.id).status, 'RETRY');
    assert.equal(rewards.retry(claim.transaction.id).status, 'RECONCILIATION');
    assert.equal(rewards.reconcile(claim.transaction.id).status, 'RETRY');
    assert.equal(rewards.retry(claim.transaction.id).status, 'RECONCILIATION');
    const final = rewards.reconcile(claim.transaction.id);

    assert.equal(final.status, 'MANUAL_REVIEW');
    assert.equal(final.attemptCount, 3);
    assert.equal(events(db, claim.transaction.id, 'MANUAL_REVIEW'), 1);
    assert.equal(events(db, claim.transaction.id, 'RELEASE'), 0);
    assert.equal(ledger.totals(CAMPAIGN_ID).reservedActive, 150);
  });

  it('a confirmed terminal rejection releases the reserved budget', () => {
    const services = setup();
    const { db, provider, rewards, ledger } = services;
    provider.setMode('HARD_REJECT');
    const before = available(services);
    const learner = makeEligible(db);

    const claim = rewards.claim({ learnerId: learner.id, campaignId: CAMPAIGN_ID });
    assert.equal(claim.transaction.status, 'TERMINAL_FAILURE');
    assert.equal(events(db, claim.transaction.id, 'RELEASE'), 1);
    assert.equal(available(services), before);
    assert.equal(ledger.totals(CAMPAIGN_ID).reservedActive, 100);

    // A new claim by the same learner is blocked by the unique claim constraint.
    const repeated = rewards.claim({ learnerId: learner.id, campaignId: CAMPAIGN_ID });
    assert.equal(repeated.duplicate, true);
    assert.equal(repeated.transaction.status, 'TERMINAL_FAILURE');
  });

  it('expired transactions release their reservation exactly once', () => {
    const services = setup({ expiryMs: 5 });
    const { db, provider, rewards, ledger } = services;
    provider.setMode('TIMEOUT_BEFORE');
    const before = available(services);
    const learner = makeEligible(db);
    const claim = rewards.claim({ learnerId: learner.id, campaignId: CAMPAIGN_ID });
    assert.equal(claim.transaction.status, 'RECONCILIATION');
    assert.equal(available(services), before - 50);

    db.prepare("UPDATE reward_transactions SET created_at = '2020-01-01T00:00:00.000Z' WHERE id = ?").run(
      claim.transaction.id,
    );
    const expired = rewards.reconcile(claim.transaction.id);
    assert.equal(expired.status, 'EXPIRED');
    assert.equal(events(db, claim.transaction.id, 'RELEASE'), 1);
    assert.equal(available(services), before);
  });

  it('manual review releases budget only when non-delivery is confirmed', () => {
    const services = setup();
    const { db, provider, rewards, ledger } = services;
    provider.setMode('TIMEOUT_BEFORE');
    const before = available(services);
    const learner = makeEligible(db);
    const claim = rewards.claim({ learnerId: learner.id, campaignId: CAMPAIGN_ID });
    rewards.reconcile(claim.transaction.id);
    rewards.retry(claim.transaction.id);
    rewards.reconcile(claim.transaction.id);
    rewards.retry(claim.transaction.id);
    const review = rewards.reconcile(claim.transaction.id);
    assert.equal(review.status, 'MANUAL_REVIEW');
    assert.equal(available(services), before - 50);
    assert.equal(ledger.totals(CAMPAIGN_ID).reservedActive, 150);

    const released = rewards.resolveManualReview(claim.transaction.id, 'NOT_DELIVERED');
    assert.equal(released.status, 'TERMINAL_FAILURE');
    assert.equal(available(services), before);
    assert.equal(ledger.totals(CAMPAIGN_ID).reservedActive, 100);
  });
});

describe('ledger integrity', () => {
  it('ledger totals match the transaction table after mixed outcomes', () => {
    const services = setup();
    const { db, provider, rewards, ledger } = services;

    const normal = makeEligible(db, 'Ledger Normal');
    rewards.claim({ learnerId: normal.id, campaignId: CAMPAIGN_ID });

    provider.setMode('HARD_REJECT');
    const rejected = makeEligible(db, 'Ledger Reject');
    rewards.claim({ learnerId: rejected.id, campaignId: CAMPAIGN_ID });

    provider.setMode('TIMEOUT_AFTER');
    const recovered = makeEligible(db, 'Ledger Recovered');
    const recoveredClaim = rewards.claim({ learnerId: recovered.id, campaignId: CAMPAIGN_ID });
    rewards.reconcile(recoveredClaim.transaction.id);

    const totals = ledger.totals(CAMPAIGN_ID);
    const issued = db
      .prepare("SELECT COALESCE(SUM(amount_mb), 0) AS s FROM reward_transactions WHERE campaign_id = ? AND status = 'ISSUED'")
      .get(CAMPAIGN_ID).s;
    const active = db
      .prepare(
        `SELECT COALESCE(SUM(amount_mb), 0) AS s FROM reward_transactions
         WHERE campaign_id = ? AND status IN ('PENDING', 'ISSUING', 'RECONCILIATION', 'RETRY', 'MANUAL_REVIEW')`,
      )
      .get(CAMPAIGN_ID).s;
    const budget = db.prepare('SELECT budget_mb FROM campaigns WHERE id = ?').get(CAMPAIGN_ID).budget_mb;

    assert.equal(totals.issuedTotal, issued);
    assert.equal(totals.reservedActive, active);
    assert.equal(totals.reservedTotal, active + issued + totals.releasedTotal);
    assert.equal(budget - totals.reservedActive - totals.issuedTotal, budget - active - issued);

    // Every ISSUED transaction has one RESERVE and one DELIVERY_CONFIRMED event.
    const issuedRows = db
      .prepare("SELECT id FROM reward_transactions WHERE campaign_id = ? AND status = 'ISSUED'")
      .all(CAMPAIGN_ID);
    for (const row of issuedRows) {
      assert.equal(events(db, row.id, 'RESERVE'), 1);
      assert.equal(events(db, row.id, 'DELIVERY_CONFIRMED'), 1);
      assert.equal(events(db, row.id, 'RELEASE'), 0);
    }
    const releasedRows = db
      .prepare("SELECT id FROM reward_transactions WHERE campaign_id = ? AND status = 'TERMINAL_FAILURE'")
      .all(CAMPAIGN_ID);
    for (const row of releasedRows) {
      assert.equal(events(db, row.id, 'RELEASE'), 1);
    }

    // The ledger is append-only at the database level.
    const firstEvent = db.prepare('SELECT id FROM ledger_events LIMIT 1').get();
    assert.throws(
      () => db.prepare("UPDATE ledger_events SET note = 'tampered' WHERE id = ?").run(firstEvent.id),
      /append-only/,
    );
    assert.throws(
      () => db.prepare('DELETE FROM ledger_events WHERE id = ?').run(firstEvent.id),
      /append-only/,
    );
  });
});
