import { DatabaseSync } from 'node:sqlite';
const db = new DatabaseSync(process.env.TEMP + '/caimex/fresh.db', { readOnly: true });
console.log('Nyasha maths tx:', JSON.stringify(db.prepare("SELECT status, amount_mb, created_at FROM reward_transactions WHERE learner_id='lrn_nyasha'").all()));
console.log('UI donor contribution:', JSON.stringify(db.prepare("SELECT reference, contributor_name, amount_cents, status FROM community_contributions WHERE contributor_name='UI Audit Donor'").all()));
console.log('downloads in IndexedDB are browser-side; table count check only for API-side data.');
db.close();
