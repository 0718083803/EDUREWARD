export type RewardStatus =
  | 'ELIGIBLE'
  | 'PENDING'
  | 'ISSUING'
  | 'ISSUED'
  | 'RECONCILIATION'
  | 'RETRY'
  | 'MANUAL_REVIEW'
  | 'EXPIRED'
  | 'TERMINAL_FAILURE';

export type ProviderMode = 'NORMAL' | 'TIMEOUT_BEFORE' | 'TIMEOUT_AFTER' | 'HARD_REJECT';

export interface Learner {
  id: string;
  name: string;
  phoneMasked: string;
  verification: string;
  preferredLanguage?: 'en' | 'sn' | 'nd';
  createdAt: string;
}

export interface LedgerEvent {
  id: string;
  transaction_id: string;
  campaign_id: string;
  event_type: 'RESERVE' | 'ISSUE_ATTEMPT' | 'DELIVERY_CONFIRMED' | 'RELEASE' | 'MANUAL_REVIEW';
  amount_mb: number;
  note: string | null;
  provider_ref: string | null;
  created_at: string;
  transaction_status?: RewardStatus;
  learner_name?: string;
}

export interface RewardTransaction {
  id: string;
  learnerId: string;
  learnerName: string;
  campaignId: string;
  amountMb: number;
  status: RewardStatus;
  providerRef: string | null;
  idempotencyKey: string;
  attemptCount: number;
  lastError: string | null;
  createdAt: string;
  updatedAt: string;
  events: LedgerEvent[];
  providerRecord: {
    mode: ProviderMode;
    status: 'PROCESSED' | 'REJECTED';
    providerRef: string | null;
    failureReason: string | null;
    createdAt: string;
  } | null;
}

export interface RewardRow {
  id: string;
  amountMb: number;
  status: RewardStatus;
  providerRef: string | null;
  idempotencyKey: string;
  attemptCount: number;
  lastError: string | null;
  createdAt: string;
  updatedAt: string;
  learnerName: string;
}

export interface Budget {
  totalMb: number;
  reservedMb: number;
  issuedMb: number;
  releasedMb: number;
  availableMb: number;
  ledgerEventCount: number;
}

export interface CampaignStats {
  enrolledLearners: number;
  lessonsCompleted: number;
  assessmentsCompleted: number;
  successfulLearners: number;
  passedLearners: number;
  rewardsIssued: number;
  rewardsInFlight: number;
  reconciliationCount: number;
  failedTransactions: number;
  capacityUsed: number;
  capacityRemaining: number;
}

export interface Campaign {
  id: string;
  title: string;
  subject: string;
  subjectKey?: 'MATHEMATICS' | 'COMBINED_SCIENCE' | 'GEOGRAPHY';
  level: string;
  curriculum: string;
  curriculumReference?: string | null;
  curriculumReviewStatus?: string | null;
  curriculumNote?: string | null;
  topic: string;
  description: string;
  rewardLabel: string;
  rewardMb: number;
  capacity: number;
  budgetMb: number;
  passThreshold: number;
  preQuestionCount: number;
  postQuestionCount: number;
  assessmentCooldownSeconds: number;
  status: string;
  isDemo: boolean;
  fundingSource?: 'CORPORATE' | 'COMMUNITY' | 'MIXED';
  communityAllocatedCents?: number;
  languages?: ('en' | 'sn' | 'nd')[];
  language?: 'en' | 'sn' | 'nd';
  translationAvailable?: boolean;
  translationReviewStatus?: string | null;
  sponsor: { id: string; name: string };
  budget: Budget;
  stats: CampaignStats;
}

export interface LessonBlock {
  type: 'paragraph' | 'heading' | 'formula' | 'list' | 'example' | 'tip' | 'image';
  text?: string;
  items?: string[];
  title?: string;
  steps?: string[];
  answer?: string;
  src?: string;
  alt?: string;
  caption?: string;
}

export interface OfflineLessonResource {
  url: string;
  bytes: number;
}

export interface OfflineLesson {
  id: string;
  campaignId: string;
  campaignTitle: string;
  title: string;
  subject: string;
  level: string;
  curriculum: string;
  topic: string;
  objectives: string[];
  content: LessonBlock[];
  estimatedMinutes: number;
  version: string;
  resources: OfflineLessonResource[];
  estimatedBytes: number;
  generatedAt: string;
  assessmentRequiresInternet: boolean;
}

export interface DownloadedLesson {
  lessonId: string;
  campaignId: string;
  campaignTitle: string;
  title: string;
  subject: string;
  level: string;
  curriculum: string;
  topic: string;
  objectives: string[];
  content: LessonBlock[];
  estimatedMinutes: number;
  version: string;
  resources: OfflineLessonResource[];
  sizeBytes: number;
  downloadedAt: string;
}

export interface ReadingProgress {
  lessonId: string;
  scrollRatio: number;
  updatedAt: string;
}

export interface Lesson {
  id: string;
  title: string;
  objectives: string[];
  content: LessonBlock[];
  estimatedMinutes: number;
}

export interface AttemptSummary {
  id: string;
  score: number;
  total: number;
  percentage: number;
  passed: number | boolean;
  createdAt: string;
}

export interface LearnerProgress {
  lessonCompleted: boolean;
  preAttempt: AttemptSummary | null;
  postAttempt: AttemptSummary | null;
  transaction: {
    id: string;
    status: RewardStatus;
    amountMb: number;
    attemptCount: number;
    createdAt: string;
    updatedAt: string;
    providerRef: string | null;
    lastError: string | null;
  } | null;
  eligible: boolean;
}

export interface CampaignDetail extends Campaign {
  lesson: Lesson | null;
  learnerProgress: LearnerProgress | null;
}

export interface Question {
  id: string;
  prompt: string;
  options: string[];
}

export interface AssessmentSession {
  sessionId: string;
  phase: 'PRE' | 'POST';
  language?: 'en' | 'sn' | 'nd';
  questions: Question[];
  passThreshold: number;
  cooldownSeconds: number;
  note: string;
}

export interface ReviewItem extends Question {
  yourAnswer: string | null;
  correctIndex: number;
  correctAnswer: string;
  isCorrect: boolean;
  explanation: string;
}

export interface SubmitResult {
  attempt: {
    id: string;
    phase: 'PRE' | 'POST';
    score: number;
    total: number;
    percentage: number;
    passed: boolean;
    passThreshold: number;
    createdAt: string;
  };
  review: ReviewItem[];
  reward: RewardTransaction | null;
  rewardDuplicate: boolean;
  rewardError: { code: string; message: string } | null;
}

export interface SponsorDashboard {
  sponsor: { id: string; name: string; contactEmail: string | null; isDemo: boolean };
  campaigns: Campaign[];
  campaign: CampaignDetail | null;
  transactions: RewardRow[];
  ledger: LedgerEvent[];
  statusCounts: Record<string, number>;
  ledgerTotals: {
    reservedTotal: number;
    releasedTotal: number;
    issuedTotal: number;
    reservedActive: number;
    eventCount: number;
  };
  provider: { simulated: boolean; mode: ProviderMode; modeLabel: string };
  engine: { maxAttempts: number; expiryMinutes: number; dailyLimit: number };
  pricing: { configured: boolean; note: string };
}

export interface ProviderTransactionRow {
  id: string;
  provider: string;
  request_key: string;
  learner_id: string;
  campaign_id: string;
  amount_mb: number;
  status: 'PROCESSED' | 'REJECTED';
  mode: ProviderMode;
  provider_ref: string | null;
  failure_reason: string | null;
  created_at: string;
}

export type CommunityPurpose = 'GENERAL' | 'MATHEMATICS' | 'COMBINED_SCIENCE' | 'GEOGRAPHY';

export interface CommunityContribution {
  id: string;
  reference: string;
  amountCents: number;
  amountUsd: number;
  currency: string;
  purpose: CommunityPurpose;
  status: 'PENDING' | 'CONFIRMED' | 'FAILED' | 'REVERSED';
  simulated: boolean;
  contributorName: string | null;
  contributorMessage: string | null;
  isAnonymous: boolean;
  paymentProvider: string;
  paymentRef: string | null;
  createdAt: string;
  confirmedAt: string | null;
  reversedAt: string | null;
}

export interface CommunitySummary {
  simulated: boolean;
  currency: string;
  label: string;
  confirmedCents: number;
  confirmedUsd: number;
  pendingCents: number;
  pendingUsd: number;
  pendingCount: number;
  reversedCents: number;
  reversedUsd: number;
  availableCents: number;
  availableUsd: number;
  allocatedCents: number;
  allocatedUsd: number;
  allocatedGrossCents: number;
  allocatedGrossUsd: number;
  releasedCents: number;
  releasedUsd: number;
  spentCents: number;
  spentUsd: number;
  dataPurchasedMb: number;
  dataPurchases: number;
  contributionsByPurpose: { purpose: CommunityPurpose; amountCents: number; amountUsd: number; contributors: number }[];
  campaigns: { id: string; title: string; subjectKey: string; allocatedCents: number; releasedCents: number; spentCents: number; allocatedUsd: number }[];
  learnersReceivingRewards: number;
  assessmentsCompleted: number;
  providerPricing: { configured: boolean; note: string };
  illustrativeExample: string;
}

export interface SponsorApplication {
  id: string;
  reference: string;
  organisationName: string;
  organisationType: string;
  industry: string | null;
  contactName: string;
  officialEmail: string;
  phone: string;
  website: string | null;
  interests: string[];
  fundingCapacityCents: number | null;
  message: string | null;
  status: 'SUBMITTED' | 'UNDER_REVIEW' | 'APPROVED' | 'REJECTED';
  reviewNote: string | null;
  reviewedAt: string | null;
  sponsorId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SponsorAccount {
  id: string;
  name: string;
  email: string | null;
  organizationType: string | null;
  industry: string | null;
  isDemo: boolean;
  isCommunityFund: boolean;
}

export interface AdminAccount {
  id: string;
  name: string;
  email: string;
}
