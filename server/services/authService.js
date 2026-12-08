import { sha256, uid } from '../utils.js';
import { AppError } from '../utils.js';
import {
  isDesignatedDemoAdmin,
  isPresentationDemoEnabled,
  PRESENTATION_DEMO_ADMIN_ID,
  PRESENTATION_DEMO_LEARNER_ID,
  PRESENTATION_DEMO_SPONSOR_ID,
} from '../config/presentationDemo.js';

const SESSION_DAYS = 7;
const COOKIE_NAME = 'edu_sid';

export function createAuthService(db) {
  const now = () => new Date().toISOString();

  const parseCookies = (header = '') => {
    const out = {};
    for (const part of String(header).split(';')) {
      const index = part.indexOf('=');
      if (index === -1) continue;
      const key = part.slice(0, index).trim();
      const value = part.slice(index + 1).trim();
      if (key) out[key] = decodeURIComponent(value);
    }
    return out;
  };

  const learnerView = (learner) => ({
    id: learner.id,
    name: learner.name,
    phoneMasked: maskLearnerPhone(learner.phone),
    preferredLanguage: learner.preferred_language || 'en',
    verification: learner.verification,
    createdAt: learner.created_at,
  });

  const sponsorView = (sponsor) => ({
    id: sponsor.id,
    name: sponsor.name,
    email: sponsor.contact_email,
    organizationType: sponsor.organization_type,
    industry: sponsor.industry,
    isDemo: Boolean(sponsor.is_demo),
    isCommunityFund: Boolean(sponsor.is_community_fund),
  });

  const adminView = (admin) => ({ id: admin.id, name: admin.name, email: admin.email });

  const createSession = ({ role, learnerId = null, sponsorId = null, adminId = null, demoMode = false }) => {
    const token = uid('sess').replace('sess_', '') + uid('t').replace('t_', '');
    const tokenHash = sha256(token);
    const createdAt = now();
    const expiresAt = new Date(Date.now() + SESSION_DAYS * 86400000).toISOString();
    db.prepare(
      `INSERT INTO auth_sessions
        (id, token_hash, role, learner_id, sponsor_id, admin_id, demo_mode, created_at, expires_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(uid('auth'), tokenHash, role, learnerId, sponsorId, adminId, demoMode ? 1 : 0, createdAt, expiresAt);
    return { token, expiresAt };
  };

  const cookieFor = (token) =>
    `${COOKIE_NAME}=${encodeURIComponent(token)}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${SESSION_DAYS * 86400}`;

  const clearCookie = () => `${COOKIE_NAME}=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0`;

  const resolve = (req) => {
    const token = parseCookies(req.headers?.cookie || '')[COOKIE_NAME];
    if (!token) return null;
    const session = db
      .prepare('SELECT * FROM auth_sessions WHERE token_hash = ?')
      .get(sha256(token));
    if (!session) return null;
    if (Date.parse(session.expires_at) <= Date.now()) {
      db.prepare('DELETE FROM auth_sessions WHERE id = ?').run(session.id);
      return null;
    }
    if (session.role === 'learner') {
      const learner = db.prepare('SELECT * FROM learners WHERE id = ?').get(session.learner_id);
      if (!learner) return null;
      return {
        role: 'learner',
        session,
        demoMode: Boolean(session.demo_mode),
        learner: learnerView(learner),
      };
    }
    if (session.role === 'sponsor') {
      const sponsor = db.prepare('SELECT * FROM sponsors WHERE id = ?').get(session.sponsor_id);
      if (!sponsor || sponsor.status !== 'APPROVED') return null;
      return {
        role: 'sponsor',
        session,
        demoMode: Boolean(session.demo_mode),
        sponsor: sponsorView(sponsor),
      };
    }
    if (session.role === 'admin') {
      const admin = db.prepare('SELECT id, name, email FROM admin_users WHERE id = ?').get(session.admin_id);
      if (!admin) return null;
      return { role: 'admin', session, demoMode: Boolean(session.demo_mode), admin: adminView(admin) };
    }
    return null;
  };

  const requireRole = (req, roles) => {
    const auth = resolve(req);
    if (!auth) throw new AppError(401, 'AUTH_REQUIRED', 'Sign in to continue.');
    if (roles && !roles.includes(auth.role)) {
      throw new AppError(403, 'FORBIDDEN_ROLE', 'This action is not available for your account type.');
    }
    return auth;
  };

  const loginSponsor = ({ email, accessCode }) => {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanCode = String(accessCode || '');
    if (!cleanEmail || !cleanCode) {
      throw new AppError(400, 'MISSING_CREDENTIALS', 'Email and sponsor access code are required.');
    }
    const sponsor = db
      .prepare('SELECT * FROM sponsors WHERE lower(contact_email) = ?')
      .get(cleanEmail);
    if (!sponsor || !sponsor.access_code_hash || sponsor.access_code_hash !== sha256(cleanCode)) {
      throw new AppError(401, 'INVALID_SPONSOR_CREDENTIALS', 'Invalid sponsor email or access code.');
    }
    if (sponsor.status !== 'APPROVED') {
      throw new AppError(403, 'SPONSOR_NOT_APPROVED', 'This sponsor account has not been approved.');
    }
    const demoMode = isPresentationDemoEnabled() && sponsor.id === PRESENTATION_DEMO_SPONSOR_ID;
    const session = createSession({ role: 'sponsor', sponsorId: sponsor.id, demoMode });
    return {
      token: session.token,
      expiresAt: session.expiresAt,
      demoMode,
      sponsor: sponsorView(sponsor),
    };
  };

  const loginAdmin = ({ email, accessCode }) => {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanCode = String(accessCode || '');
    const admin = db.prepare('SELECT * FROM admin_users WHERE lower(email) = ?').get(cleanEmail);
    if (!admin || admin.access_code_hash !== sha256(cleanCode)) {
      throw new AppError(401, 'INVALID_ADMIN_CREDENTIALS', 'Invalid administrator email or access code.');
    }
    const demoMode = isPresentationDemoEnabled() && isDesignatedDemoAdmin(admin);
    const session = createSession({ role: 'admin', adminId: admin.id, demoMode });
    return {
      token: session.token,
      expiresAt: session.expiresAt,
      demoMode,
      admin: adminView(admin),
    };
  };

  const switchDemoRole = (req, requestedRole) => {
    if (!isPresentationDemoEnabled()) {
      throw new AppError(403, 'DEMO_MODE_DISABLED', 'Presentation demo mode is not enabled on this server.');
    }
    const current = resolve(req);
    if (!current) throw new AppError(401, 'AUTH_REQUIRED', 'Sign in as the designated demo account first.');
    const canSwitch =
      current.demoMode || (current.role === 'admin' && isDesignatedDemoAdmin(current.admin));
    if (!canSwitch) {
      throw new AppError(403, 'DEMO_SWITCH_DENIED', 'Only the designated presentation demo account can switch roles.');
    }

    const role = String(requestedRole || '').toLowerCase();
    let next;
    if (role === 'learner') {
      const learner = db.prepare('SELECT * FROM learners WHERE id = ?').get(PRESENTATION_DEMO_LEARNER_ID);
      if (!learner) throw new AppError(409, 'DEMO_LEARNER_MISSING', 'The seeded presentation learner is missing.');
      next = {
        session: createSession({ role: 'learner', learnerId: learner.id, demoMode: true }),
        payload: { role: 'learner', learner: learnerView(learner), redirect: '/' },
      };
    } else if (role === 'sponsor') {
      const sponsor = db.prepare('SELECT * FROM sponsors WHERE id = ?').get(PRESENTATION_DEMO_SPONSOR_ID);
      if (!sponsor || sponsor.status !== 'APPROVED') {
        throw new AppError(409, 'DEMO_SPONSOR_MISSING', 'The seeded presentation sponsor is unavailable.');
      }
      next = {
        session: createSession({ role: 'sponsor', sponsorId: sponsor.id, demoMode: true }),
        payload: { role: 'sponsor', sponsor: sponsorView(sponsor), redirect: '/sponsor' },
      };
    } else if (role === 'admin') {
      const admin = db.prepare('SELECT id, name, email FROM admin_users WHERE id = ?').get(PRESENTATION_DEMO_ADMIN_ID);
      if (!admin) throw new AppError(409, 'DEMO_ADMIN_MISSING', 'The seeded presentation administrator is missing.');
      next = {
        session: createSession({ role: 'admin', adminId: admin.id, demoMode: true }),
        payload: { role: 'admin', admin: adminView(admin), redirect: '/admin' },
      };
    } else {
      throw new AppError(400, 'DEMO_ROLE_INVALID', 'Choose learner, sponsor or admin.');
    }

    db.prepare('DELETE FROM auth_sessions WHERE id = ?').run(current.session.id);
    return {
      token: next.session.token,
      expiresAt: next.session.expiresAt,
      demoMode: true,
      label: 'PRESENTATION DEMO MODE',
      ...next.payload,
    };
  };

  const logout = (req) => {
    const token = parseCookies(req.headers?.cookie || '')[COOKIE_NAME];
    if (token) {
      db.prepare('DELETE FROM auth_sessions WHERE token_hash = ?').run(sha256(token));
    }
  };

  const assertSameOrigin = (req, _res, next) => {
    const origin = req.headers?.origin;
    if (!origin) return next();
    const host = req.headers.host;
    try {
      if (new URL(origin).host !== host) {
        throw new AppError(403, 'CSRF_ORIGIN_REJECTED', 'Cross-site request rejected.');
      }
      next();
    } catch (error) {
      if (error instanceof AppError) return next(error);
      return next(new AppError(403, 'CSRF_ORIGIN_REJECTED', 'Cross-site request rejected.'));
    }
  };

  return {
    resolve,
    requireRole,
    loginSponsor,
    loginAdmin,
    switchDemoRole,
    logout,
    createSession,
    cookieFor,
    clearCookie,
    assertSameOrigin,
    parseCookies,
  };
}

function maskLearnerPhone(phone) {
  const digits = String(phone || '').replace(/[^\d+]/g, '');
  if (digits.length <= 5) return '•••';
  return `${digits.slice(0, 3)}•••••${digits.slice(-2)}`;
}
