import type {
  AssessmentSession,
  Campaign,
  CampaignDetail,
  Learner,
  OfflineLesson,
  ProviderMode,
  ProviderTransactionRow,
  RewardTransaction,
  SponsorDashboard,
  SubmitResult,
  CommunitySummary,
  CommunityContribution,
  SponsorApplication,
  SponsorAccount,
  AdminAccount,
} from '../types';
import type { Language } from '../hooks/useI18n';

const BASE = '/api';

export class ApiError extends Error {
  code: string;
  status: number;
  details?: Record<string, unknown>;

  constructor(status: number, code: string, message: string, details?: Record<string, unknown>) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${BASE}${path}`, {
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      ...init,
    });
  } catch {
    throw new ApiError(0, 'NETWORK_ERROR', 'Cannot reach the EduReward API. Is the server running?');
  }
  const text = await response.text();
  const data = text ? JSON.parse(text) : null;
  if (!response.ok) {
    const error = data?.error || {};
    throw new ApiError(
      response.status,
      error.code || 'REQUEST_FAILED',
      error.message || 'The request failed.',
      error.details,
    );
  }
  return data as T;
}

const post = <T,>(path: string, body: unknown) =>
  request<T>(path, { method: 'POST', body: JSON.stringify(body) });
const put = <T,>(path: string, body: unknown) =>
  request<T>(path, { method: 'PUT', body: JSON.stringify(body) });

export const api = {
  campaigns: (language?: Language) =>
    request<{ campaigns: Campaign[] }>(`/campaigns${language ? `?language=${encodeURIComponent(language)}` : ''}`),
  campaign: (id: string, learnerId?: string | null, language?: Language) => {
    const params = new URLSearchParams();
    if (learnerId) params.set('learnerId', learnerId);
    if (language) params.set('language', language);
    const query = params.toString();
    return request<{ campaign: CampaignDetail }>(`/campaigns/${id}${query ? `?${query}` : ''}`);
  },

  login: (name: string, phone: string, language?: Language) =>
    post<{ learner: Learner; returning: boolean }>('/learners/login', { name, phone, language }),
  learner: (id: string) => request<{ learner: Learner }>(`/learners/${id}`),
  setLearnerLanguage: (id: string, language: Language) =>
    put<{ learner: Learner }>(`/learners/${encodeURIComponent(id)}/language`, { language }),
  learnerRewards: (id: string) => request<{ rewards: RewardTransaction[] }>(`/learners/${id}/rewards`),

  completeLesson: (lessonId: string, learnerId: string) =>
    post<{ lessonCompleted: boolean; campaignId: string }>(`/lessons/${lessonId}/complete`, { learnerId }),

  offlineLesson: (lessonId: string, language?: Language) =>
    request<{ lesson: OfflineLesson }>(
      `/lessons/${encodeURIComponent(lessonId)}/offline${language ? `?language=${encodeURIComponent(language)}` : ''}`,
    ),

  startAssessment: (payload: { learnerId: string; campaignId: string; phase: 'PRE' | 'POST'; language?: Language }) =>
    post<{ assessment: AssessmentSession }>('/assessments/start', payload),
  submitAssessment: (sessionId: string, payload: { learnerId: string; answers: Record<string, number> }) =>
    post<SubmitResult>(`/assessments/${sessionId}/submit`, payload),

  claimReward: (learnerId: string, campaignId: string) =>
    post<{ transaction: RewardTransaction; duplicate: boolean; message: string }>('/rewards/claim', {
      learnerId,
      campaignId,
    }),
  transaction: (id: string) => request<{ transaction: RewardTransaction }>(`/rewards/${id}`),
  reconcile: (id: string) =>
    post<{ transaction: RewardTransaction; note: string }>(`/rewards/${id}/reconcile`, {}),
  retry: (id: string) => post<{ transaction: RewardTransaction }>(`/rewards/${id}/retry`, {}),
  manualReview: (id: string, outcome: 'DELIVERED' | 'NOT_DELIVERED') =>
    post<{ transaction: RewardTransaction }>(`/rewards/${id}/manual-review`, { outcome }),

  sponsorDashboard: (sponsorId: string, campaignId?: string) =>
    request<SponsorDashboard>(
      `/sponsor/${sponsorId}/dashboard${campaignId ? `?campaignId=${encodeURIComponent(campaignId)}` : ''}`,
    ),

  providerStatus: () =>
    request<{ simulated: boolean; mode: ProviderMode; modeLabel: string; modes: ProviderMode[]; note: string }>(
      '/provider/status',
    ),
  providerTransactions: () =>
    request<{ simulated: boolean; transactions: ProviderTransactionRow[] }>('/provider/transactions'),
  setProviderMode: (mode: ProviderMode) =>
    put<{ mode: ProviderMode; modeLabel: string; note: string }>('/provider/mode', { mode }),

  demoTimeoutAfterDelivery: () =>
    post<{ simulation: boolean; learner: Learner; transaction: RewardTransaction; steps: string[] }>(
      '/demo/timeout-after-delivery',
      {},
    ),
  sweepExpired: () => post<{ expired: number; message: string }>('/demo/sweep-expired', {}),
  resetDemo: () =>
    post<{ reset: boolean; demoMode?: boolean; role?: 'learner' | 'sponsor' | 'admin'; learner?: Learner; message: string }>(
      '/demo/reset',
      {},
    ),

  communitySummary: () => request<{ summary: CommunitySummary }>('/community/summary'),
  createCommunityContribution: (payload: {
    amountCents: number;
    contributorName?: string | null;
    message?: string | null;
    anonymous?: boolean;
    purpose: 'GENERAL' | 'MATHEMATICS' | 'COMBINED_SCIENCE' | 'GEOGRAPHY';
    idempotencyKey?: string;
  }) =>
    post<{
      contribution: CommunityContribution;
      duplicate: boolean;
      payment: { simulated: true; paymentRef: string; checkoutLabel: string; note: string };
      label: string;
    }>('/community/contributions', payload),
  confirmCommunityContribution: (id: string) =>
    post<{
      contribution: CommunityContribution;
      duplicate: boolean;
      payment: { simulated: true; status: 'CONFIRMED'; note: string };
      label: string;
    }>(`/community/contributions/${encodeURIComponent(id)}/confirm`, {}),
  sponsorApplicationStatus: (reference: string, email: string) =>
    request<{ application: SponsorApplication; note: string }>(
      `/sponsor-applications/status?reference=${encodeURIComponent(reference)}&email=${encodeURIComponent(email)}`,
    ),
  createSponsorApplication: (payload: {
    organisationName: string;
    organisationType: string;
    industry?: string;
    contactName: string;
    officialEmail: string;
    phone: string;
    website?: string;
    interests: string[];
    fundingCapacityCents?: number | null;
    message?: string;
  }) => post<{ application: SponsorApplication; note: string }>('/sponsor-applications', payload),

  me: () =>
    request<{
      authenticated: boolean;
      role: string | null;
      demoMode?: boolean;
      learner?: Learner;
      sponsor?: SponsorAccount;
      admin?: AdminAccount;
    }>('/auth/me'),
  sponsorLogin: (email: string, accessCode: string) =>
    post<{ authenticated: true; role: 'sponsor'; demoMode?: boolean; sponsor: SponsorAccount }>('/auth/sponsor/login', { email, accessCode }),
  adminLogin: (email: string, accessCode: string) =>
    post<{ authenticated: true; role: 'admin'; demoMode?: boolean; admin: AdminAccount }>('/auth/admin/login', { email, accessCode }),
  switchDemoRole: (role: 'learner' | 'sponsor' | 'admin') =>
    post<{
      demoMode: true;
      label: string;
      role: 'learner' | 'sponsor' | 'admin';
      redirect: string;
      learner?: Learner;
      sponsor?: SponsorAccount;
      admin?: AdminAccount;
    }>('/auth/demo/switch', { role }),
  logout: () => post<{ authenticated: false }>('/auth/logout', {}),

  createSponsorCampaign: (payload: {
    title: string;
    description: string;
    subjectKey: 'MATHEMATICS' | 'COMBINED_SCIENCE' | 'GEOGRAPHY';
    topic?: string;
    rewardMb: number;
    capacity: number;
    budgetMb: number;
    passThreshold?: number;
    preQuestionCount?: number;
    postQuestionCount?: number;
    languages?: ('en' | 'sn' | 'nd')[];
    lessonTitle?: string;
    curriculumReference?: string;
  }) => post<{ campaign: Campaign; note: string }>('/sponsor/campaigns', payload),

  adminApplications: (status?: string) =>
    request<{ applications: SponsorApplication[] }>(`/admin/applications${status ? `?status=${encodeURIComponent(status)}` : ''}`),
  adminOverview: () =>
    request<{
      applications: SponsorApplication[];
      campaigns: { id: string; title: string; subject_key: string; funding_source: string; status: string; sponsor_id: string }[];
      community: CommunitySummary;
    }>('/admin/overview'),
  addProviderPrice: (payload: {
    providerName: string;
    bundleMb: number;
    bundlePriceCents: number;
    currency?: string;
    source: string;
    effectiveDate: string;
    verified?: boolean;
  }) => post<{ price: { id: string; provider_name: string; bundle_mb: number; bundle_price_cents: number; verified: number } }>(
    '/admin/provider-prices',
    payload,
  ),
  reviewSponsorApplication: (id: string, status: 'UNDER_REVIEW' | 'APPROVED' | 'REJECTED', note?: string) =>
    post<{ application: SponsorApplication; sponsor: unknown; accessCode: string | null }>(
      `/admin/applications/${encodeURIComponent(id)}/review`,
      { status, note },
    ),
  adminCommunitySummary: () => request<{ summary: CommunitySummary }>('/admin/community/summary'),
  allocateCommunityFunds: (payload: { campaignId: string; amountCents: number; note?: string }) =>
    post<{ allocation: { id: string; reference: string; campaign_id: string; amount_cents: number; status: string } }>(
      '/admin/community/allocations',
      payload,
    ),
  adminProviderPrices: () =>
    request<{
      prices: { id: string; provider_name: string; bundle_mb: number; bundle_price_cents: number; currency: string; source: string; verified: number }[];
    }>('/admin/provider-prices'),
  adminDataPurchase: (payload: { allocationId: string; providerPriceId: string; amountCents: number; idempotencyKey: string }) =>
    post<{ purchase: { id: string; reference: string; data_mb: number; amount_cents: number }; duplicate: boolean; note?: string }>(
      '/admin/community/data-purchases',
      payload,
    ),
  adminAudit: () =>
    request<{
      audit: { id: string; actor_id: string; action: string; target_type: string; target_id: string; details: string | null; created_at: string }[];
    }>('/admin/audit'),
};

export const SPONSOR_ID = 'spn_zimconnect_demo';
