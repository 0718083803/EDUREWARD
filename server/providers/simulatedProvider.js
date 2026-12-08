import { nowIso, providerRef, uid } from '../utils.js';

/**
 * ConnectivityProvider contract.
 * A real telco adapter would implement the same two methods:
 *   issueReward({ requestKey, learnerId, campaignId, amountMb, phone, modeOverride })
 *     -> { result: 'CONFIRMED' | 'REJECTED' | 'TIMEOUT', providerRef?, reason? }
 *   checkTransactionStatus(requestKey)
 *     -> { result: 'CONFIRMED' | 'REJECTED' | 'NOT_FOUND', providerRef?, reason? }
 *
 * The adapter must be idempotent on requestKey: replaying a request after a
 * timeout may never deliver a second bundle.
 */

export const PROVIDER_MODES = ['NORMAL', 'TIMEOUT_BEFORE', 'TIMEOUT_AFTER', 'HARD_REJECT'];

const MODE_LABELS = {
  NORMAL: 'Normal delivery',
  TIMEOUT_BEFORE: 'Timeout before delivery',
  TIMEOUT_AFTER: 'Timeout after delivery',
  HARD_REJECT: 'Hard rejection',
};

export function createSimulatedProvider(db, { autoAdvanceMs = 0 } = {}) {
  const getMode = () => {
    const row = db.prepare("SELECT value FROM settings WHERE key = 'provider_mode'").get();
    return row && PROVIDER_MODES.includes(row.value) ? row.value : 'NORMAL';
  };

  const setMode = (mode) => {
    if (!PROVIDER_MODES.includes(mode)) {
      throw new Error(`Unknown provider mode: ${mode}`);
    }
    db.prepare(
      `INSERT INTO settings (key, value) VALUES ('provider_mode', ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
    ).run(mode);
    return mode;
  };

  const findByKey = (requestKey) =>
    db.prepare('SELECT * FROM provider_transactions WHERE request_key = ?').get(requestKey) || null;

  const insertProviderTransaction = ({ requestKey, learnerId, campaignId, amountMb, status, mode, reference, reason }) => {
    db.prepare(
      `INSERT INTO provider_transactions
        (id, provider, request_key, learner_id, campaign_id, amount_mb, status, mode, provider_ref, failure_reason, created_at)
       VALUES (?, 'simulated', ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(uid('ptx'), requestKey, learnerId, campaignId, amountMb, status, mode, reference, reason, nowIso());
  };

  const toProviderResult = (row) => {
    if (!row) return { result: 'NOT_FOUND' };
    if (row.status === 'PROCESSED') return { result: 'CONFIRMED', providerRef: row.provider_ref };
    return { result: 'REJECTED', reason: row.failure_reason || 'Rejected by provider' };
  };

  return {
    name: 'simulated',
    getMode,
    setMode,
    modeLabel: (mode = getMode()) => MODE_LABELS[mode],

    issueReward({ requestKey, learnerId, campaignId, amountMb, phone, modeOverride }) {
      const existing = findByKey(requestKey);
      if (existing) {
        // Idempotent replay: return what the provider actually recorded, no duplicate delivery.
        return { ...toProviderResult(existing), replayed: true };
      }

      const mode = modeOverride && PROVIDER_MODES.includes(modeOverride) ? modeOverride : getMode();

      if (mode === 'HARD_REJECT') {
        insertProviderTransaction({
          requestKey, learnerId, campaignId, amountMb, status: 'REJECTED', mode,
          reference: null, reason: 'wallet not eligible for this bundle',
        });
        return { result: 'REJECTED', reason: 'wallet not eligible for this bundle' };
      }

      const reference = providerRef();

      if (mode === 'TIMEOUT_BEFORE') {
        // Nothing was recorded at the provider: delivery never happened.
        return { result: 'TIMEOUT', reason: 'No provider response received', mode };
      }

      insertProviderTransaction({
        requestKey, learnerId, campaignId, amountMb, status: 'PROCESSED', mode,
        reference, reason: null,
      });

      if (mode === 'TIMEOUT_AFTER') {
        // Delivered, but the acknowledgement was lost.
        return { result: 'TIMEOUT', reason: 'Provider acknowledgement timed out', providerRef: reference, mode };
      }

      return { result: 'CONFIRMED', providerRef: reference, mode };
    },

    checkTransactionStatus(requestKey) {
      return toProviderResult(findByKey(requestKey));
    },

    listTransactions() {
      return db
        .prepare('SELECT * FROM provider_transactions ORDER BY created_at DESC LIMIT 100')
        .all();
    },
  };
}
