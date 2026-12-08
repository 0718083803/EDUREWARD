import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AppError, nowIso, sha256 } from '../utils.js';
import { resolveLanguage } from '../content/curriculum.js';
import { isPresentationDemoEnabled, PRESENTATION_DEMO_LEARNER_ID } from '../config/presentationDemo.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.join(here, '..', '..', 'public');

export function createPublicRoutes({ db, learners, campaigns, assessments, rewards, provider, auth }) {
  const router = express.Router();

  const requireLearner = (req, learnerId) => {
    const session = auth.requireRole(req, ['learner']);
    if (!learnerId || session.learner.id !== learnerId) {
      throw new AppError(403, 'LEARNER_SESSION_MISMATCH', 'Learner actions must use the signed-in learner.');
    }
    return session;
  };

  const requireProviderRole = (req, transactionId = null) => {
    const session = auth.requireRole(req, ['sponsor', 'admin']);
    if (!transactionId || session.role === 'admin') return session;
    const txn = rewards.getRaw(transactionId);
    if (!txn) throw new AppError(404, 'TRANSACTION_NOT_FOUND', 'Reward transaction not found.');
    const campaign = db.prepare('SELECT sponsor_id FROM campaigns WHERE id = ?').get(txn.campaign_id);
    if (!campaign || campaign.sponsor_id !== session.sponsor.id) {
      throw new AppError(403, 'CAMPAIGN_NOT_OWNED', 'This transaction belongs to another sponsor.');
    }
    return session;
  };

  router.get('/health', (req, res) => {
    res.json({
      ok: true,
      time: nowIso(),
      provider: 'simulated',
      engine: rewards.config,
      features: {
        multiSubject: true,
        languages: ['en', 'sn', 'nd'],
        communityFund: true,
        sponsorApplications: true,
      },
    });
  });

  router.get('/campaigns', (req, res) => {
    res.json({ campaigns: campaigns.list(null, resolveLanguage(req.query.language)) });
  });

  router.get('/campaigns/:campaignId', (req, res) => {
    const learnerId = req.query.learnerId || null;
    res.json({
      campaign: campaigns.detail(req.params.campaignId, learnerId, resolveLanguage(req.query.language)),
    });
  });

  router.post('/learners/login', (req, res) => {
    const result = learners.login(req.body || {});
    const language = resolveLanguage(req.body?.language);
    if (!result.returning) {
      db.prepare('UPDATE learners SET preferred_language = ? WHERE id = ?').run(language, result.learner.id);
    } else {
      db.prepare('UPDATE learners SET preferred_language = ? WHERE id = ?').run(language, result.learner.id);
    }
    // The designated presentation learner signs in with the normal demo button;
    // in presentation mode that session also carries the demo flag so the
    // presenter can switch into sponsor/admin workflows without a second login.
    const demoMode = isPresentationDemoEnabled() && result.learner.id === PRESENTATION_DEMO_LEARNER_ID;
    const session = auth.createSession({ role: 'learner', learnerId: result.learner.id, demoMode });
    res.setHeader('Set-Cookie', auth.cookieFor(session.token));
    res.json({ learner: result.learner, returning: result.returning, authenticated: true, language, demoMode });
  });

  router.get('/learners/:learnerId', (req, res) => {
    const session = requireLearner(req, req.params.learnerId);
    res.json({ learner: session.learner });
  });

  router.get('/learners/:learnerId/rewards', (req, res) => {
    requireLearner(req, req.params.learnerId);
    res.json({ rewards: rewards.listForLearner(req.params.learnerId) });
  });

  router.put('/learners/:learnerId/language', (req, res) => {
    requireLearner(req, req.params.learnerId);
    const language = resolveLanguage(req.body?.language);
    db.prepare('UPDATE learners SET preferred_language = ? WHERE id = ?').run(language, req.params.learnerId);
    res.json({
      learner: {
        id: req.params.learnerId,
        preferredLanguage: language,
      },
    });
  });

  router.get('/lessons/:lessonId/offline', (req, res) => {
    const lessonRow = db.prepare('SELECT * FROM lessons WHERE id = ?').get(req.params.lessonId);
    if (!lessonRow) throw new AppError(404, 'LESSON_NOT_FOUND', 'Lesson not found.');
    const language = resolveLanguage(req.query.language);
    const localization = db
      .prepare('SELECT * FROM lesson_localizations WHERE lesson_id = ? AND language = ?')
      .get(lessonRow.id, language);
    const objectives = JSON.parse(localization?.objectives || lessonRow.objectives);
    const content = JSON.parse(localization?.content || lessonRow.content);
    const campaign = db
      .prepare('SELECT id, title, subject, subject_key FROM campaigns WHERE id = ?')
      .get(lessonRow.campaign_id);
    const versionSource = JSON.stringify({ objectives, content, language });
    const resources = content
      .filter((block) => block.type === 'image' && typeof block.src === 'string')
      .map((block) => {
        const url = block.src;
        let bytes = 0;
        try {
          const assetPath = path.join(publicDir, url.replace(/^\/+/, ''));
          if (fs.existsSync(assetPath)) bytes = fs.statSync(assetPath).size;
        } catch {
          bytes = 0;
        }
        return { url, bytes, alt: block.alt || null, caption: block.caption || null };
      });
    const contentBytes = Buffer.byteLength(JSON.stringify({ objectives, content }), 'utf8');
    const estimatedBytes = contentBytes + resources.reduce((total, resource) => total + resource.bytes, 0);
    res.json({
      lesson: {
        id: lessonRow.id,
        campaignId: campaign.id,
        campaignTitle: campaign.title,
        subject: campaign.subject,
        subjectKey: campaign.subject_key,
        language,
        translationReviewStatus: localization?.review_status || null,
        title: localization?.title || lessonRow.title,
        objectives,
        content,
        estimatedMinutes: lessonRow.estimated_minutes,
        version: sha256(versionSource).slice(0, 12),
        resources,
        estimatedBytes,
        assessmentRequiresInternet: true,
      },
      note: 'Offline lesson content is read-only. Assessments are scored on the server and require internet.',
    });
  });

  router.post('/lessons/:lessonId/complete', (req, res) => {
    const { learnerId } = req.body || {};
    requireLearner(req, learnerId);
    const lesson = db.prepare('SELECT * FROM lessons WHERE id = ?').get(req.params.lessonId);
    if (!lesson) throw new AppError(404, 'LESSON_NOT_FOUND', 'Lesson not found.');
    db.prepare(
      'INSERT OR IGNORE INTO lesson_completions (learner_id, lesson_id, campaign_id, completed_at) VALUES (?, ?, ?, ?)',
    ).run(learnerId, lesson.id, lesson.campaign_id, nowIso());
    res.json({
      lessonCompleted: true,
      lessonId: lesson.id,
      campaignId: lesson.campaign_id,
      note: 'Lesson completion recorded. It enables the post-assessment; it does not award a reward by itself.',
    });
  });

  router.post('/assessments/start', (req, res) => {
    const { learnerId, campaignId, phase } = req.body || {};
    requireLearner(req, learnerId);
    if (!campaignId) throw new AppError(400, 'MISSING_FIELDS', 'campaignId and phase are required.');
    res.json({
      assessment: assessments.start({
        learnerId,
        campaignId,
        phase,
        language: req.body?.language || req.query.language,
      }),
    });
  });

  router.post('/assessments/:sessionId/submit', (req, res) => {
    const { learnerId, answers } = req.body || {};
    requireLearner(req, learnerId);
    res.json(assessments.submit({ learnerId, sessionId: req.params.sessionId, answers }));
  });

  // Claims carry no reward value and accept no score: eligibility is re-checked
  // against the stored post-assessment inside the reward engine.
  router.post('/rewards/claim', (req, res) => {
    const { learnerId, campaignId } = req.body || {};
    requireLearner(req, learnerId);
    if (!campaignId) throw new AppError(400, 'MISSING_FIELDS', 'campaignId is required.');
    const result = rewards.claim({ learnerId, campaignId });
    res.json({
      transaction: result.transaction,
      duplicate: result.duplicate,
      message: result.duplicate
        ? 'A reward transaction already exists for this learner and campaign. No new reward was created.'
        : 'Reward transaction created once; eligibility, budget and capacity were checked server-side.',
    });
  });

  router.get('/rewards/:transactionId', (req, res) => {
    const session = auth.requireRole(req, ['learner', 'sponsor', 'admin']);
    const txn = rewards.getRaw(req.params.transactionId);
    if (!txn) throw new AppError(404, 'TRANSACTION_NOT_FOUND', 'Reward transaction not found.');
    if (session.role === 'learner' && txn.learner_id !== session.learner.id) {
      throw new AppError(403, 'TRANSACTION_NOT_OWNED', 'This reward belongs to another learner.');
    }
    if (session.role === 'sponsor') {
      const campaign = db.prepare('SELECT sponsor_id FROM campaigns WHERE id = ?').get(txn.campaign_id);
      if (!campaign || campaign.sponsor_id !== session.sponsor.id) {
        throw new AppError(403, 'CAMPAIGN_NOT_OWNED', 'This reward belongs to another sponsor.');
      }
    }
    res.json({ transaction: rewards.getTransaction(req.params.transactionId) });
  });

  router.post('/rewards/:transactionId/reconcile', (req, res) => {
    requireProviderRole(req, req.params.transactionId);
    res.json({
      transaction: rewards.reconcile(req.params.transactionId),
      note: 'Reconciliation queried the simulated provider. No reward was re-sent during this check.',
    });
  });

  router.post('/rewards/:transactionId/retry', (req, res) => {
    requireProviderRole(req, req.params.transactionId);
    const modeOverride = req.body?.modeOverride;
    res.json({
      transaction: rewards.retry(req.params.transactionId, { modeOverride }),
      note: 'Retry reuses the original idempotency key and logical transaction.',
    });
  });

  router.post('/rewards/:transactionId/manual-review', (req, res) => {
    requireProviderRole(req, req.params.transactionId);
    const outcome = req.body?.outcome;
    res.json({ transaction: rewards.resolveManualReview(req.params.transactionId, outcome) });
  });

  router.get('/provider/status', (req, res) => {
    res.json({
      simulated: true,
      mode: provider.getMode(),
      modeLabel: provider.modeLabel(),
      modes: ['NORMAL', 'TIMEOUT_BEFORE', 'TIMEOUT_AFTER', 'HARD_REJECT'],
      note: 'Simulated connectivity provider. No real telco network or bundle is contacted.',
    });
  });

  router.get('/provider/transactions', (req, res) => {
    auth.requireRole(req, ['sponsor', 'admin']);
    res.json({
      simulated: true,
      transactions: provider.listTransactions(),
    });
  });

  return router;
}
