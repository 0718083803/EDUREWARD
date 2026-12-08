import type { RewardStatus } from '../types';

export type Tone = 'slate' | 'emerald' | 'sky' | 'amber' | 'rose' | 'violet' | 'brand';

export const BADGE_TONES: Record<Tone, string> = {
  slate: 'bg-ink-100 text-ink-700 ring-ink-200',
  emerald: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  sky: 'bg-sky-50 text-sky-700 ring-sky-200',
  amber: 'bg-amber-50 text-amber-800 ring-amber-200',
  rose: 'bg-rose-50 text-rose-700 ring-rose-200',
  violet: 'bg-violet-50 text-violet-700 ring-violet-200',
  brand: 'bg-brand-50 text-brand-700 ring-brand-200',
};

export const STATUS_META: Record<
  RewardStatus,
  { label: string; tone: Tone; description: string }
> = {
  ELIGIBLE: {
    label: 'Eligible',
    tone: 'brand',
    description: 'Learner met the post-assessment threshold. No reward transaction exists yet.',
  },
  PENDING: {
    label: 'Pending',
    tone: 'sky',
    description: 'Budget reserved. Issuance is queued.',
  },
  ISSUING: {
    label: 'Issuing',
    tone: 'sky',
    description: 'Reward request in flight with the provider.',
  },
  ISSUED: {
    label: 'Issued',
    tone: 'emerald',
    description: 'Delivery confirmed by the provider. Budget converted to spend.',
  },
  RECONCILIATION: {
    label: 'Reconciliation',
    tone: 'amber',
    description: 'Provider outcome uncertain. Budget stays reserved while reconciliation checks what actually happened.',
  },
  RETRY: {
    label: 'Retry scheduled',
    tone: 'amber',
    description: 'Provider had no delivery record. Same logical transaction can be retried with the original idempotency key.',
  },
  MANUAL_REVIEW: {
    label: 'Manual review',
    tone: 'violet',
    description: 'Retry attempts exhausted. Budget stays reserved until a human resolves it.',
  },
  EXPIRED: {
    label: 'Expired',
    tone: 'slate',
    description: 'Processing window expired. Reservation released once.',
  },
  TERMINAL_FAILURE: {
    label: 'Terminal failure',
    tone: 'rose',
    description: 'Provider definitively rejected the reward. Reservation released.',
  },
};

export const EVENT_META: Record<
  string,
  { label: string; tone: Tone; description: string }
> = {
  RESERVE: { label: 'Budget reserved', tone: 'sky', description: 'Campaign budget reserved atomically.' },
  ISSUE_ATTEMPT: { label: 'Issue attempt', tone: 'brand', description: 'One reward request sent to the simulated provider.' },
  DELIVERY_CONFIRMED: { label: 'Delivery confirmed', tone: 'emerald', description: 'Provider confirmed delivery.' },
  RELEASE: { label: 'Reservation released', tone: 'slate', description: 'Reserved budget returned to the campaign once.' },
  MANUAL_REVIEW: { label: 'Manual review', tone: 'violet', description: 'Reservation retained pending human resolution.' },
};

export const PROVIDER_MODES: {
  value: 'NORMAL' | 'TIMEOUT_BEFORE' | 'TIMEOUT_AFTER' | 'HARD_REJECT';
  label: string;
  description: string;
}[] = [
  {
    value: 'NORMAL',
    label: 'Normal delivery',
    description: 'Provider accepts and confirms the reward.',
  },
  {
    value: 'TIMEOUT_BEFORE',
    label: 'Timeout before delivery',
    description: 'No delivery, no definitive response. Must reconcile and retry.',
  },
  {
    value: 'TIMEOUT_AFTER',
    label: 'Timeout after delivery',
    description: 'Reward delivered, acknowledgement lost. Reconciliation must not re-send.',
  },
  {
    value: 'HARD_REJECT',
    label: 'Hard rejection',
    description: 'Provider definitively rejects. Reservation is released.',
  },
];
