import express from 'express';
import { AppError } from '../utils.js';

export function createAuthRoutes({ auth }) {
  const router = express.Router();

  router.get('/auth/me', (req, res) => {
    const session = auth.resolve(req);
    if (!session) {
      res.json({ authenticated: false, role: null });
      return;
    }
    if (session.role === 'learner') {
      res.json({ authenticated: true, role: 'learner', learner: session.learner });
      return;
    }
    if (session.role === 'sponsor') {
      res.json({ authenticated: true, role: 'sponsor', sponsor: session.sponsor });
      return;
    }
    res.json({ authenticated: true, role: 'admin', admin: session.admin });
  });

  router.post('/auth/sponsor/login', auth.assertSameOrigin, (req, res) => {
    const result = auth.loginSponsor(req.body || {});
    res.setHeader('Set-Cookie', auth.cookieFor(result.token));
    res.json({ authenticated: true, role: 'sponsor', sponsor: result.sponsor });
  });

  router.post('/auth/admin/login', auth.assertSameOrigin, (req, res) => {
    const result = auth.loginAdmin(req.body || {});
    res.setHeader('Set-Cookie', auth.cookieFor(result.token));
    res.json({ authenticated: true, role: 'admin', admin: result.admin });
  });

  router.post('/auth/logout', (req, res) => {
    auth.logout(req);
    res.setHeader('Set-Cookie', auth.clearCookie());
    res.json({ authenticated: false });
  });

  router.get('/auth/learner-session', (req, res) => {
    const session = auth.resolve(req);
    if (!session || session.role !== 'learner') {
      throw new AppError(401, 'AUTH_REQUIRED', 'No learner session found.');
    }
    res.json({ authenticated: true, role: 'learner', learner: session.learner });
  });

  return router;
}
