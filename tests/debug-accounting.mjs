import { createDb } from '../server/database/db.js';
import { createCommunityService } from '../server/services/communityService.js';
import { createSimulatedPaymentProvider } from '../server/providers/simulatedPaymentProvider.js';

const db = createDb(':memory:');
const community = createCommunityService({ db, paymentProvider: createSimulatedPaymentProvider() });
console.log('summary before:', JSON.stringify(community.summary().availableCents));
try {
  const { contribution } = community.createContribution({ amountCents: 5000, purpose: 'GENERAL', contributorName: 'Debug' });
  console.log('contribution:', contribution.id, contribution.status);
  const conf = community.confirmContribution({ id: contribution.id, paymentRef: 'r1' });
  console.log('confirm:', conf.contribution.status);
  console.log('summary after confirm:', community.summary().availableCents);
  const alloc = community.allocateFunds({ campaignId: 'cmp_form3_science_demo', amountCents: 4000, adminId: 't' });
  console.log('allocate ok:', alloc.allocation.id);
} catch (error) {
  console.log('ERROR:', error.code, '-', error.message);
}
