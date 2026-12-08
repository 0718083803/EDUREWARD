import { DatabaseSync } from 'node:sqlite';
const db = new DatabaseSync(process.env.TEMP + '/caimex/baseline.db', { readOnly: true });
const rows = db.prepare('SELECT c.id, c.sponsor_id, s.name AS sponsor_name, c.funding_source FROM campaigns c JOIN sponsors s ON s.id = c.sponsor_id ORDER BY c.id').all();
for (const r of rows) console.log(`${r.id} | sponsor=${r.sponsor_id} (${r.sponsor_name.slice(0, 34)}) | funding=${r.funding_source}`);
db.close();
