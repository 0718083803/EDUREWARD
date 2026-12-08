import { randomUUID, createHash } from 'node:crypto';

export const nowIso = () => new Date().toISOString();

export const uid = (prefix) => `${prefix}_${randomUUID().replace(/-/g, '').slice(0, 16)}`;

export const providerRef = () => `sim_${randomUUID().replace(/-/g, '').slice(0, 12)}`;

export const sha256 = (value) => createHash('sha256').update(String(value)).digest('hex');

export function maskPhone(phone) {
  if (!phone) return 'Unavailable';
  const digits = String(phone).replace(/[^\d+]/g, '');
  if (digits.length <= 5) return '•••';
  return `${digits.slice(0, 3)}•••••${digits.slice(-2)}`;
}

export class AppError extends Error {
  constructor(status, code, message, details = undefined) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}
