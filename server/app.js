import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cors from 'cors';
import express from 'express';
import { createDb } from './database/db.js';
import { createLedgerService } from './services/ledgerService.js';
import { createCampaignService } from './services/campaignService.js';
import { createRewardService } from './services/rewardService.js';
import { createAssessmentService } from './services/assessmentService.js';
import { createLearnerService } from './services/learnerService.js';
import { createSimulatedProvider } from './providers/simulatedProvider.js';
import { createPublicRoutes } from './routes/publicRoutes.js';
import { createSponsorRoutes } from './routes/sponsorRoutes.js';
import { createDemoRoutes } from './routes/demoRoutes.js';
import { createAuthRoutes } from './routes/authRoutes.js';
import { createSponsorApplicationRoutes } from './routes/sponsorApplicationRoutes.js';
import { createCommunityRoutes } from './routes/communityRoutes.js';
import { createAdminRoutes } from './routes/adminRoutes.js';
import { createAuthService } from './services/authService.js';
import { createCommunityService } from './services/communityService.js';
import { createSponsorApplicationService } from './services/sponsorApplicationService.js';
import { createSimulatedPaymentProvider } from './providers/simulatedPaymentProvider.js';
import { createRateLimiter } from './middleware/rateLimit.js';
import { errorHandler, notFoundHandler } from './middleware/errors.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.join(here, '..', 'dist');

export function createApp(options = {}) {
  const db = options.db || createDb();
  const provider = options.provider || createSimulatedProvider(db);
  const paymentProvider = options.paymentProvider || createSimulatedPaymentProvider();
  const ledger = createLedgerService(db);
  const rewards = createRewardService(db, provider, ledger, options.engineOptions);
  const campaigns = createCampaignService(db, ledger);
  const assessments = createAssessmentService(db, rewards);
  const learners = createLearnerService(db);
  const auth = createAuthService(db);
  const community = createCommunityService({ db, paymentProvider });
  const sponsorApplications = createSponsorApplicationService(db);

  const services = {
    campaigns,
    ledger,
    rewards,
    assessments,
    learners,
    provider,
    auth,
    community,
    sponsorApplications,
    paymentProvider,
  };
  const context = { db, ...services };

  const app = express();
  app.disable('x-powered-by');
  app.use(cors());
  app.use(express.json({ limit: '256kb' }));

  const sensitiveRateLimit = createRateLimiter({ windowMs: 60_000, max: 120 });
  const communityRateLimit = createRateLimiter({ windowMs: 60_000, max: 15 });

  const api = express.Router();
  api.use(sensitiveRateLimit);
  api.use(createAuthRoutes(context));
  api.use(createPublicRoutes(context));
  api.use(createSponsorRoutes(context));
  api.use(createSponsorApplicationRoutes(context));
  api.use(createAdminRoutes(context));
  api.use('/demo', createDemoRoutes(context));
  api.use(createCommunityRoutes(context));
  api.use(notFoundHandler);
  app.use('/api', api);

  if (fs.existsSync(path.join(distDir, 'index.html'))) {
    app.use(express.static(distDir));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api')) return next();
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.use(errorHandler);
  return { app, db, services };
}
