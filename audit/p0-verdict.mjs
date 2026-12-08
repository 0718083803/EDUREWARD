import { DatabaseSync } from 'node:sqlite';
const db = new DatabaseSync(process.env.TEMP + '/caimex/p0.db', { readOnly: true });
const tx = db.prepare("SELECT id, status, amount_mb FROM reward_transactions WHERE id = 'tx_98f7eb0bf3fd44f3'").get();
const events = db.prepare("SELECT event_type FROM ledger_events WHERE transaction_id = 'tx_98f7eb0bf3fd44f3' ORDER BY created_at").all().map((e) => e.event_type);
const prov = db.prepare("SELECT status FROM provider_transactions WHERE request_key = (SELECT idempotency_key FROM reward_transactions WHERE id = 'tx_98f7eb0bf3fd44f3')").all();
const budget = db.prepare("SELECT budget_mb FROM campaigns WHERE id = 'cmp_form3_science_demo'").get();
console.log('P0-3 VERDICT: tx', tx?.status, '| events:', events.join(' -> '), '| provider:', prov[0]?.status, '| science budget:', budget?.budget_mb, 'MB');
console.log('P0-2 VERDICT: budget increased by purchases =', budget?.budget_mb > 10000 ? 'YES (+' + (budget.budget_mb - 10000) + ' MB)' : 'NO');
db.close();
