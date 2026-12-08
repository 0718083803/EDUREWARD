import { nowIso, uid } from '../utils.js';

/**
 * Append-only ledger. Nothing in this service updates or deletes prior events;
 * SQLite triggers reject UPDATE/DELETE on the table itself.
 */
export function createLedgerService(db) {
  const record = ({ transactionId, campaignId, type, amountMb = 0, note = null, providerReference = null, createdAt = nowIso() }) => {
    const id = uid('evt');
    db.prepare(
      `INSERT INTO ledger_events
        (id, transaction_id, campaign_id, event_type, amount_mb, note, provider_ref, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(id, transactionId, campaignId, type, amountMb, note, providerReference, createdAt);
    return { id, transactionId, campaignId, type, amountMb, note, providerReference, createdAt };
  };

  const totals = (campaignId) => {
    const rows = db
      .prepare(
        `SELECT event_type AS type, SUM(amount_mb) AS amount, COUNT(*) AS count
         FROM ledger_events WHERE campaign_id = ? GROUP BY event_type`,
      )
      .all(campaignId);
    const sum = (type) => Number(rows.find((row) => row.type === type)?.amount || 0);
    const reservedTotal = sum('RESERVE');
    const releasedTotal = sum('RELEASE');
    const issuedTotal = sum('DELIVERY_CONFIRMED');
    const reservedActive = Math.max(0, reservedTotal - releasedTotal - issuedTotal);
    return {
      reservedTotal,
      releasedTotal,
      issuedTotal,
      reservedActive,
      eventCount: rows.reduce((total, row) => total + row.count, 0),
    };
  };

  const list = (campaignId, limit = 300) =>
    db
      .prepare(
        `SELECT e.*, rt.status AS transaction_status, l.name AS learner_name
         FROM ledger_events e
         JOIN reward_transactions rt ON rt.id = e.transaction_id
         JOIN learners l ON l.id = rt.learner_id
         WHERE e.campaign_id = ?
         ORDER BY e.created_at DESC, e.rowid DESC
         LIMIT ?`,
      )
      .all(campaignId, limit);

  const forTransaction = (transactionId) =>
    db
      .prepare('SELECT * FROM ledger_events WHERE transaction_id = ? ORDER BY created_at ASC, rowid ASC')
      .all(transactionId);

  return { record, totals, list, forTransaction };
}
