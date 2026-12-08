import { AppError, maskPhone, nowIso, uid } from '../utils.js';

export function createLearnerService(db) {
  const normalizePhone = (raw) => {
    let digits = String(raw || '').replace(/\D/g, '');
    if (digits.startsWith('00')) digits = digits.slice(2);
    if (digits.startsWith('263')) {
      const rest = digits.slice(3);
      if (/^7[1-9]\d{7}$/.test(rest)) return `+263${rest}`;
    }
    if (/^07[1-9]\d{7}$/.test(digits)) return `+263${digits.slice(1)}`;
    if (/^7[1-9]\d{7}$/.test(digits)) return `+263${digits}`;
    return null;
  };

  const present = (learner) => ({
    id: learner.id,
    name: learner.name,
    phoneMasked: maskPhone(learner.phone),
    verification: learner.verification,
    createdAt: learner.created_at,
  });

  const login = ({ name, phone }) => {
    const cleanName = String(name || '').trim();
    if (cleanName.length < 2 || cleanName.length > 80) {
      throw new AppError(400, 'INVALID_NAME', 'Please enter the learner name (2–80 characters).');
    }
    const normalizedPhone = normalizePhone(phone);
    if (!normalizedPhone) {
      throw new AppError(
        400,
        'INVALID_PHONE',
        'Enter a valid Zimbabwe mobile number, for example 0772 000 101 or +263 772 000 101.',
      );
    }

    const existing = db.prepare('SELECT * FROM learners WHERE phone = ?').get(normalizedPhone);
    if (existing) return { learner: present(existing), returning: true };

    const id = uid('lrn');
    db.prepare(
      'INSERT INTO learners (id, name, phone, verification, created_at) VALUES (?, ?, ?, ?, ?)',
    ).run(id, cleanName, normalizedPhone, 'SIMULATED', nowIso());
    const learner = db.prepare('SELECT * FROM learners WHERE id = ?').get(id);
    return { learner: present(learner), returning: false };
  };

  const getById = (id) => {
    const learner = db.prepare('SELECT * FROM learners WHERE id = ?').get(id);
    if (!learner) throw new AppError(404, 'LEARNER_NOT_FOUND', 'Learner not found.');
    return present(learner);
  };

  return { login, getById };
}
