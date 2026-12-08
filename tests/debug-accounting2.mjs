import { createDb } from '../server/database/db.js';
import { createCommunityService } from '../server/services/communityService.js';
import { createSimulatedPaymentProvider } from '../server/providers/simulatedPaymentProvider.js';

const SCIENCE = 'cmp_form3_science_demo';
const ADMIN = 'admin_accounting_test';

const db = createDb(':memory:');
console.log('1. db created; campaigns:', db.prepare('SELECT COUNT(*) c FROM campaigns').get().c);
const community = createCommunityService({ db, paymentProvider: createSimulatedPaymentProvider() });
console.log('2. service created');

const contributionId = community.createContribution({ amountCents: 5000, purpose: 'GENERAL' }).contribution.id;
console.log('3. contribution:', contributionId);
community.confirmContribution({ id: contributionId, paymentRef: 'r1' });
console.log('4. confirmed; available:', community.summary().availableCents);

const campaignRow = db.prepare('SELECT id FROM campaigns WHERE id = ?').get(SCIENCE);
console.log('5. campaign exists:', JSON.stringify(campaignRow));

const allocRes = community.allocateFunds({ campaignId: SCIENCE, amountCents: 4000, adminId: ADMIN });
console.log('6. allocateFunds returned:', JSON.stringify(allocRes));
