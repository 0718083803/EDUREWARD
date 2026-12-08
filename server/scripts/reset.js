import { createDb, resetDb } from '../database/db.js';
import { CAMPAIGN_ID } from '../database/seed.js';

const db = createDb();

if (process.argv.includes('--reset')) {
  resetDb(db);
  console.log('[seed] database reset and reseeded with demonstration data.');
} else {
  console.log('[seed] database ready (existing data kept). Use --reset to rebuild demo data.');
}

const counts = {
  learners: db.prepare('SELECT COUNT(*) AS c FROM learners').get().c,
  campaigns: db.prepare('SELECT COUNT(*) AS c FROM campaigns').get().c,
  transactions: db.prepare('SELECT COUNT(*) AS c FROM reward_transactions').get().c,
  ledgerEvents: db.prepare('SELECT COUNT(*) AS c FROM ledger_events').get().c,
};
console.log('[seed]', counts, 'campaign:', CAMPAIGN_ID);
