import { AppError, nowIso, uid } from '../utils.js';
import { withImmediateTransaction } from '../database/db.js';

const CAPACITY_STATUSES = ['PENDING', 'ISSUING', 'ISSUED', 'RECONCILIATION', 'RETRY', 'MANUAL_REVIEW'];
const UNRESOLVED_STATUSES = ['RECONCILIATION', 'RETRY'];

export const TRANSACTION_STATES = [
  'ELIGIBLE',
  'PENDING',
  'ISSUING',
  'ISSUED',
  'RECONCILIATION',
  'RETRY',
  'MANUAL_REVIEW',
  'EXPIRED',
  'TERMINAL_FAILURE',
];

/**
 * The reward engine owns eligibility, budget reservation, idempotency,
 * issuance, reconciliation and release. It never lets delivery uncertainty
 * release a reservation or create a second logical transaction.
 */
export function createRewardService(db, provider, ledger, options = {}) {
  const maxAttempts = options.maxAttempts ?? Number(process.env.EDUREWARD_MAX_ATTEMPTS || 3);
  const expiryMs = options.expiryMs ?? Number(process.env.EDUREWARD_EXPIRY_MS || 30 * 60 * 1000);
  const dailyLimit = options.dailyLimit ?? Number(process.env.EDUREWARD_DAILY_LIMIT || 5);
  const autoReconcile = options.autoReconcile ?? process.env.EDUREWARD_AUTO_RECONCILE !== 'false';
  const reconcileDelayMs = options.reconcileDelayMs ?? 2200;

  const getRaw = (id) =>
    db.prepare('SELECT * FROM reward_transactions WHERE id = ?').get(id) || null;

  const providerRecordFor = (key) =>
    db.prepare('SELECT mode, status, provider_ref AS providerRef, failure_reason AS failureReason, created_at AS createdAt FROM provider_transactions WHERE request_key = ?').get(key) || null;

  const present = (row) => {
    if (!row) return null;
    const learner = db.prepare('SELECT name, phone FROM learners WHERE id = ?').get(row.learner_id);
    return {
      id: row.id,
      learnerId: row.learner_id,
      learnerName: learner?.name || 'Unknown learner',
      campaignId: row.campaign_id,
      amountMb: row.amount_mb,
      status: row.status,
      providerRef: row.provider_ref,
      idempotencyKey: row.idempotency_key,
      attemptCount: row.attempt_count,
      lastError: row.last_error,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      events: ledger.forTransaction(row.id),
      providerRecord: providerRecordFor(row.idempotency_key),
    };
  };

  const getTransaction = (id) => {
    const row = getRaw(id);
    if (!row) throw new AppError(404, 'TRANSACTION_NOT_FOUND', 'Reward transaction not found.');
    return present(row);
  };

  const listForLearner = (learnerId) =>
    db
      .prepare('SELECT * FROM reward_transactions WHERE learner_id = ? ORDER BY created_at DESC')
      .all(learnerId)
      .map(present);

  const listForCampaign = (campaignId) =>
    db
      .prepare('SELECT * FROM reward_transactions WHERE campaign_id = ? ORDER BY created_at DESC')
      .all(campaignId);

  const update = (id, fields) => {
    const entries = Object.entries(fields);
    const assignments = entries.map(([key]) => `${key} = ?`).join(', ');
    db.prepare(
      `UPDATE reward_transactions SET ${assignments}, updated_at = ? WHERE id = ?`,
    ).run(...entries.map(([, value]) => value), nowIso(), id);
  };

  const isExpired = (txn) => Date.now() - Date.parse(txn.created_at) >= expiryMs;

  const scheduleReconcile = (transactionId) => {
    if (!autoReconcile) return;
    const timer = setTimeout(() => {
      try {
        reconcile(transactionId, { automatic: true });
      } catch (error) {
        console.error('[reward-engine] automatic reconciliation failed:', error.message);
      }
    }, reconcileDelayMs);
    timer.unref?.();
  };

  const markIssued = (txn, providerReference, note) => {
    update(txn.id, { status: 'ISSUED', provider_ref: providerReference, last_error: null });
    ledger.record({
      transactionId: txn.id,
      campaignId: txn.campaign_id,
      type: 'DELIVERY_CONFIRMED',
      amountMb: txn.amount_mb,
      note,
      providerReference,
    });
  };

  const markTerminalFailure = (txn, reason) => {
    update(txn.id, { status: 'TERMINAL_FAILURE', last_error: reason });
    ledger.record({
      transactionId: txn.id,
      campaignId: txn.campaign_id,
      type: 'RELEASE',
      amountMb: txn.amount_mb,
      note: `Confirmed terminal failure. Reserved budget released. ${reason}`,
      providerReference: txn.provider_ref,
    });
  };

  const markManualReview = (txn, reason) => {
    update(txn.id, { status: 'MANUAL_REVIEW', last_error: reason });
    ledger.record({
      transactionId: txn.id,
      campaignId: txn.campaign_id,
      type: 'MANUAL_REVIEW',
      amountMb: txn.amount_mb,
      note: `Moved to manual review; reservation retained. ${reason}`,
    });
  };

  const applyIssueOutcome = (transactionId, outcome) => {
    const txn = getRaw(transactionId);

    if (outcome.result === 'CONFIRMED') {
      update(transactionId, { status: 'ISSUING' });
      markIssued(txn, outcome.providerRef, 'Simulated provider confirmed delivery.');
      return getTransaction(transactionId);
    }

    if (outcome.result === 'REJECTED') {
      markTerminalFailure(txn, `Simulated provider rejected the request: ${outcome.reason || 'unknown reason'}.`);
      return getTransaction(transactionId);
    }

    // TIMEOUT or any unknown provider outcome: delivery is uncertain.
    // Never guess failure; keep the reservation and reconcile.
    update(transactionId, {
      status: 'RECONCILIATION',
      last_error: `Provider response uncertain (${outcome.reason || 'timeout'}). Awaiting reconciliation; budget retained.`,
    });
    scheduleReconcile(transactionId);
    return getTransaction(transactionId);
  };

  const issue = (transactionId, { modeOverride } = {}) => {
    const txn = getRaw(transactionId);
    if (!txn) throw new AppError(404, 'TRANSACTION_NOT_FOUND', 'Reward transaction not found.');
    if (!['PENDING', 'RETRY'].includes(txn.status)) {
      throw new AppError(409, 'INVALID_TRANSITION', `Cannot issue a reward in state ${txn.status}.`);
    }
    if (txn.attempt_count >= maxAttempts) {
      markManualReview(txn, 'Maximum retry attempts reached.');
      return getTransaction(transactionId);
    }
    const learner = db.prepare('SELECT phone FROM learners WHERE id = ?').get(txn.learner_id);

    db.prepare(
      'UPDATE reward_transactions SET status = ?, attempt_count = attempt_count + 1, updated_at = ? WHERE id = ?',
    ).run('ISSUING', nowIso(), transactionId);
    ledger.record({
      transactionId,
      campaignId: txn.campaign_id,
      type: 'ISSUE_ATTEMPT',
      amountMb: txn.amount_mb,
      note: `Reward issuance attempt ${txn.attempt_count + 1} sent to simulated provider (idempotency key reused).`,
      providerReference: txn.provider_ref,
    });

    let outcome;
    try {
      outcome = provider.issueReward({
        requestKey: txn.idempotency_key,
        learnerId: txn.learner_id,
        campaignId: txn.campaign_id,
        amountMb: txn.amount_mb,
        phone: learner?.phone,
        modeOverride,
      });
    } catch (error) {
      // Provider crashed or the transport failed: an uncertain outcome.
      outcome = { result: 'TIMEOUT', reason: `Provider call failed: ${error.message}` };
    }
    return applyIssueOutcome(transactionId, outcome);
  };

  const claim = ({ learnerId, campaignId, modeOverride }) => {
    const outcome = withImmediateTransaction(db, () => {
      const campaign = db.prepare('SELECT * FROM campaigns WHERE id = ?').get(campaignId);
      if (!campaign) throw new AppError(404, 'CAMPAIGN_NOT_FOUND', 'Campaign not found.');
      const learner = db.prepare('SELECT * FROM learners WHERE id = ?').get(learnerId);
      if (!learner) throw new AppError(404, 'LEARNER_NOT_FOUND', 'Learner not found.');

      if (campaign.status !== 'ACTIVE') {
        throw new AppError(409, 'CAMPAIGN_NOT_ACTIVE', 'This campaign is not accepting claims.');
      }

      const existing = db
        .prepare('SELECT * FROM reward_transactions WHERE learner_id = ? AND campaign_id = ?')
        .get(learnerId, campaignId);
      if (existing) return { duplicate: true, transactionId: existing.id };

      const passed = db
        .prepare(
          "SELECT 1 AS ok FROM assessment_attempts WHERE learner_id = ? AND campaign_id = ? AND phase = 'POST' AND passed = 1 LIMIT 1",
        )
        .get(learnerId, campaignId);
      if (!passed) {
        throw new AppError(403, 'NOT_ELIGIBLE', 'A passing post-assessment is required before claiming a reward.');
      }

      const dayStart = `${new Date().toISOString().slice(0, 10)}T00:00:00.000Z`;
      const todayCount = db
        .prepare('SELECT COUNT(*) AS count FROM reward_transactions WHERE learner_id = ? AND created_at >= ?')
        .get(learnerId, dayStart).count;
      if (todayCount >= dailyLimit) {
        throw new AppError(429, 'DAILY_LIMIT_REACHED', `Daily reward limit of ${dailyLimit} claims reached.`);
      }

      const used = db
        .prepare(
          `SELECT COUNT(*) AS count FROM reward_transactions WHERE campaign_id = ? AND status IN (${CAPACITY_STATUSES.map(() => '?').join(',')})`,
        )
        .get(campaignId, ...CAPACITY_STATUSES).count;
      if (used >= campaign.capacity) {
        throw new AppError(409, 'CAPACITY_EXHAUSTED', 'This campaign has reached its learner capacity.');
      }

      const financials = ledger.totals(campaignId);
      const available = campaign.budget_mb - financials.reservedActive - financials.issuedTotal;
      if (available < campaign.reward_mb) {
        throw new AppError(409, 'BUDGET_EXHAUSTED', 'The campaign budget cannot fund another reward.');
      }

      const transactionId = uid('tx');
      const idempotencyKey = uid('idem');
      const createdAt = nowIso();
      db.prepare(
        `INSERT INTO reward_transactions
          (id, learner_id, campaign_id, amount_mb, status, provider_ref, idempotency_key, attempt_count, last_error, created_at, updated_at)
         VALUES (?, ?, ?, ?, 'PENDING', NULL, ?, 0, NULL, ?, ?)`,
      ).run(transactionId, learnerId, campaignId, campaign.reward_mb, idempotencyKey, createdAt, createdAt);

      ledger.record({
        transactionId,
        campaignId,
        type: 'RESERVE',
        amountMb: campaign.reward_mb,
        note: `Campaign budget of ${campaign.reward_mb} MB reserved atomically for eligible learner.`,
        createdAt,
      });

      return { duplicate: false, transactionId };
    });

    if (outcome.duplicate) {
      return { transaction: getTransaction(outcome.transactionId), duplicate: true };
    }
    return { transaction: issue(outcome.transactionId, { modeOverride }), duplicate: false };
  };

  const expireTransaction = (transactionId, note = 'Processing window expired; reservation released.') => {
    const txn = getRaw(transactionId);
    if (!txn) throw new AppError(404, 'TRANSACTION_NOT_FOUND', 'Reward transaction not found.');
    if (!['PENDING', 'RECONCILIATION', 'RETRY'].includes(txn.status)) {
      throw new AppError(409, 'INVALID_TRANSITION', `Cannot expire a transaction in state ${txn.status}.`);
    }
    update(transactionId, { status: 'EXPIRED', last_error: note });
    ledger.record({
      transactionId,
      campaignId: txn.campaign_id,
      type: 'RELEASE',
      amountMb: txn.amount_mb,
      note,
      providerReference: txn.provider_ref,
    });
    return getTransaction(transactionId);
  };

  const reconcile = (transactionId, { automatic = false } = {}) => {
    const txn = getRaw(transactionId);
    if (!txn) throw new AppError(404, 'TRANSACTION_NOT_FOUND', 'Reward transaction not found.');
    if (!UNRESOLVED_STATUSES.includes(txn.status)) {
      throw new AppError(409, 'INVALID_TRANSITION', `Cannot reconcile a transaction in state ${txn.status}.`);
    }

    if (isExpired(txn)) return expireTransaction(transactionId);

    // Reconciliation asks the provider what actually happened; it never re-sends.
    const providerState = provider.checkTransactionStatus(txn.idempotency_key);

    if (providerState.result === 'CONFIRMED') {
      markIssued(
        txn,
        providerState.providerRef || txn.provider_ref,
        'Reconciliation confirmed provider delivery. Reward was not re-sent; reservation converted to issued.',
      );
      return getTransaction(transactionId);
    }

    if (providerState.result === 'REJECTED') {
      markTerminalFailure(txn, `Provider confirmed rejection during reconciliation: ${providerState.reason || 'rejected'}.`);
      return getTransaction(transactionId);
    }

    if (txn.attempt_count >= maxAttempts) {
      markManualReview(txn, `Provider has no delivery record after ${txn.attempt_count} attempts. Manual review required.`);
      return getTransaction(transactionId);
    }

    update(transactionId, {
      status: 'RETRY',
      last_error: automatic
        ? 'Provider has no delivery record yet. Reservation retained; retry available.'
        : 'Reconciliation found no delivery record. Reservation retained; retry available.',
    });
    return getTransaction(transactionId);
  };

  const retry = (transactionId, { modeOverride } = {}) => {
    const txn = getRaw(transactionId);
    if (!txn) throw new AppError(404, 'TRANSACTION_NOT_FOUND', 'Reward transaction not found.');
    if (txn.status !== 'RETRY') {
      throw new AppError(409, 'INVALID_TRANSITION', 'Only transactions marked RETRY can be retried.');
    }
    if (txn.attempt_count >= maxAttempts) {
      markManualReview(txn, 'Maximum retry attempts reached.');
      return getTransaction(transactionId);
    }
    // Same logical transaction, same idempotency key: a timeout never creates a new claim.
    return issue(transactionId, { modeOverride });
  };

  const resolveManualReview = (transactionId, outcome) => {
    const txn = getRaw(transactionId);
    if (!txn) throw new AppError(404, 'TRANSACTION_NOT_FOUND', 'Reward transaction not found.');
    if (txn.status !== 'MANUAL_REVIEW') {
      throw new AppError(409, 'INVALID_TRANSITION', 'Only MANUAL_REVIEW transactions can be resolved this way.');
    }
    if (outcome === 'DELIVERED') {
      markIssued(txn, 'manual_confirmed', 'Manual review confirmed delivery at the provider. Reservation converted to issued.');
    } else if (outcome === 'NOT_DELIVERED') {
      update(transactionId, { status: 'TERMINAL_FAILURE', last_error: 'Manual review confirmed non-delivery.' });
      ledger.record({
        transactionId,
        campaignId: txn.campaign_id,
        type: 'RELEASE',
        amountMb: txn.amount_mb,
        note: 'Manual review confirmed non-delivery; reserved budget released.',
      });
    } else {
      throw new AppError(400, 'INVALID_OUTCOME', 'Outcome must be DELIVERED or NOT_DELIVERED.');
    }
    return getTransaction(transactionId);
  };

  const sweepExpired = () => {
    const cutoff = new Date(Date.now() - expiryMs).toISOString();
    const rows = db
      .prepare(
        `SELECT id FROM reward_transactions
         WHERE status IN ('PENDING', 'RECONCILIATION', 'RETRY') AND created_at < ?`,
      )
      .all(cutoff);
    let expired = 0;
    for (const row of rows) {
      try {
        const txn = getRaw(row.id);
        if (!txn) continue;
        // Delivery uncertainty must be resolved against the provider before any
        // budget is released: expiring a transaction the provider actually
        // processed would free budget for data the learner already received.
        if (txn.status === 'RECONCILIATION' || txn.status === 'RETRY') {
          const state = provider.checkTransactionStatus(txn.idempotency_key);
          if (state.result === 'CONFIRMED') {
            markIssued(
              txn,
              state.providerRef || txn.provider_ref,
              'Expiry sweep confirmed provider delivery; reward was not re-sent and the reservation converted to issued.',
            );
            continue;
          }
          if (state.result === 'REJECTED') {
            markTerminalFailure(
              txn,
              `Expiry sweep: provider confirmed rejection (${state.reason || 'rejected'}); reserved budget released.`,
            );
            continue;
          }
        }
        expireTransaction(row.id);
        expired += 1;
      } catch (error) {
        console.error('[reward-engine] expiry sweep failed:', error.message);
      }
    }
    return expired;
  };

  /** Startup recovery: auto-reconcile timers live in process memory, so a restart
   *  orphans transactions left in RECONCILIATION/RETRY. Ask the provider what
   *  actually happened for each one; never re-send (the idempotency key is reused). */
  const recoverUnresolved = () => {
    const rows = db
      .prepare("SELECT id FROM reward_transactions WHERE status IN ('RECONCILIATION', 'RETRY')")
      .all();
    let confirmed = 0;
    let rejected = 0;
    let unresolved = 0;
    for (const row of rows) {
      try {
        const txn = getRaw(row.id);
        if (!txn) continue;
        const state = provider.checkTransactionStatus(txn.idempotency_key);
        if (state.result === 'CONFIRMED') {
          markIssued(
            txn,
            state.providerRef || txn.provider_ref,
            'Startup recovery confirmed provider delivery; reward was not re-sent.',
          );
          confirmed += 1;
        } else if (state.result === 'REJECTED') {
          markTerminalFailure(
            txn,
            `Startup recovery: provider confirmed rejection (${state.reason || 'rejected'}); reserved budget released.`,
          );
          rejected += 1;
        } else {
          unresolved += 1;
        }
      } catch (error) {
        console.error('[reward-engine] startup recovery failed:', error.message);
        unresolved += 1;
      }
    }
    return { total: rows.length, confirmed, rejected, unresolved };
  };

  return {
    claim,
    issue,
    reconcile,
    retry,
    resolveManualReview,
    expireTransaction,
    sweepExpired,
    recoverUnresolved,
    getTransaction,
    listForLearner,
    listForCampaign,
    getRaw,
    config: { maxAttempts, expiryMs, dailyLimit, autoReconcile, reconcileDelayMs },
  };
}
