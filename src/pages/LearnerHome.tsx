import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  ClipboardCheck,
  Database,
  GraduationCap,
  Landmark,
  Lock,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Users,
  Wallet,
  Wifi,
} from 'lucide-react';
import { api } from '../services/api';
import { usePolling } from '../hooks/usePolling';
import { useLearner } from '../hooks/useLearner';
import { useI18n } from '../hooks/useI18n';
import { Badge, Card, DemoBadge, ProgressBar, Spinner } from '../components/ui';
import { SignInCard } from '../features/learner/SignInCard';
import { formatMb } from '../utils/format';

const STEPS = [
  { icon: BookOpen, title: 'Learn', text: 'Work through a short, curriculum-aligned lesson.' },
  { icon: ClipboardCheck, title: 'Prove', text: 'Pass the server-scored post-assessment.' },
  { icon: Wallet, title: 'Reserve', text: 'Campaign budget is reserved atomically.' },
  { icon: Wifi, title: 'Unlock', text: 'The reward is issued and delivery is confirmed.' },
];

export function LearnerHome() {
  const { learner } = useLearner();
  const { language, t } = useI18n();
  const { data, loading, error } = usePolling(() => api.campaigns(language), 0, [language]);

  return (
    <div className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
      <section className="relative mt-6 overflow-hidden rounded-3xl bg-ink-950 text-white">
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-brand-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 left-1/3 h-64 w-64 rounded-full bg-brand-400/10 blur-3xl" />
        <div className="relative grid gap-10 p-6 sm:p-10 lg:grid-cols-[1.15fr_0.85fr] lg:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="brand" className="bg-brand-500/15 text-brand-200 ring-brand-400/30">
                <Sparkles size={11} /> {t('home.heroBadge')}
              </Badge>
              <DemoBadge>Prototype · simulated telco</DemoBadge>
            </div>
            <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl lg:text-[42px] lg:leading-[1.1]">
              {t('home.heroTitle1')}
              <span className="text-brand-300"> {t('home.heroTitle2')}</span>
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-ink-200 sm:text-[15px]">
              {t('home.heroDescription')}
            </p>
            <div className="mt-4 inline-flex max-w-xl flex-wrap items-center gap-2 rounded-xl border border-brand-400/25 bg-brand-500/10 px-3.5 py-2 text-[11.5px] font-medium leading-snug text-brand-100">
              {t('home.zwStrip')}
            </div>
            <div className="mt-6 flex flex-wrap items-center gap-2.5">
              <a
                href="#campaign"
                className="inline-flex items-center gap-2 rounded-xl bg-brand-500 px-4 py-2.5 text-sm font-bold text-ink-950 transition hover:bg-brand-400"
              >
                {t('home.browseCampaigns')} <ArrowRight size={15} />
              </a>
              <Link
                to="/sponsor"
                className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10"
              >
                {t('home.sponsorDashboard')}
              </Link>
              <Link
                to="/become-a-sponsor"
                className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10"
              >
                {t('home.becomeSponsor')}
              </Link>
              <Link
                to="/community-fund"
                className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10"
              >
                {t('home.communityFund')}
              </Link>
            </div>
            <div className="mt-7 flex flex-wrap gap-x-6 gap-y-2 text-[11px] text-ink-300">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck size={13} className="text-brand-300" /> Server-side scoring
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Lock size={13} className="text-brand-300" /> Atomic budget reservation
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Database size={13} className="text-brand-300" /> Append-only ledger
              </span>
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/[0.06] p-4 backdrop-blur-sm">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-ink-300">Reward flow</p>
            <div className="mt-3 space-y-2">
              {[
                { icon: Landmark, label: 'Sponsor funds campaign', tag: 'Budget' },
                { icon: BookOpen, label: 'Learner completes lesson', tag: 'Education' },
                { icon: ClipboardCheck, label: 'Post-assessment passed', tag: 'Proof' },
                { icon: Wifi, label: 'Data reward delivered', tag: 'Outcome' },
              ].map((row, index) => (
                <div
                  key={row.label}
                  className="flex items-center gap-3 rounded-xl border border-white/5 bg-ink-900/60 px-3 py-2.5"
                >
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-500/15 text-brand-300">
                    <row.icon size={14} />
                  </span>
                  <span className="flex-1 text-xs font-medium text-ink-100">{row.label}</span>
                  <span className="text-[9px] font-bold uppercase tracking-wider text-ink-400">{row.tag}</span>
                  {index < 3 && <span className="hidden" />}
                </div>
              ))}
            </div>
            <p className="mt-3 text-[10px] leading-relaxed text-ink-400">
              Illustrative flow. The live campaign figures below come from the application database.
            </p>
          </div>
        </div>
      </section>

      <section className="mt-8 rounded-2xl border border-brand-100 bg-brand-50/60 p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-brand-700">
              {t('home.zimbabweTitle')}
            </p>
            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-ink-600">{t('home.zimbabweBody')}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge tone="brand">{t('community.purposeMath')}</Badge>
            <Badge tone="brand">{t('community.purposeScience')}</Badge>
            <Badge tone="brand">{t('community.purposeGeography')}</Badge>
          </div>
        </div>
      </section>

      <section id="campaign" className="mt-10 scroll-mt-24">
        <div className="mb-4 flex items-end justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-brand-700">{t('home.openCampaigns')}</p>
            <h2 className="text-xl font-bold tracking-tight text-ink-900">{t('home.campaignProgrammes')}</h2>
          </div>
          <span className="hidden items-center gap-1.5 text-xs text-ink-500 sm:inline-flex">
            <Users size={14} /> Data refreshes from the platform
          </span>
        </div>

        {loading && <Spinner label="Loading campaigns…" />}
        {error && (
          <Card className="p-6 text-sm text-rose-700">
            {error}
            <p className="mt-1 text-xs text-ink-500">Start the API with <code>npm run dev</code>.</p>
          </Card>
        )}

        {data?.campaigns.map((campaign) => {
          const capacityPct = Math.round((campaign.stats.capacityUsed / campaign.capacity) * 100);
          return (
            <Card key={campaign.id} className="overflow-hidden">
              <div className="grid gap-5 p-5 sm:p-6 lg:grid-cols-[1.5fr_1fr]">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone="brand">{campaign.subject}</Badge>
                    <Badge tone="slate">{campaign.level}</Badge>
                    <Badge tone="slate">{campaign.curriculum}</Badge>
                    {campaign.isDemo && <DemoBadge>Seeded campaign</DemoBadge>}
                    {campaign.fundingSource && (
                      <Badge tone={campaign.fundingSource === 'COMMUNITY' ? 'emerald' : campaign.fundingSource === 'MIXED' ? 'sky' : 'slate'}>
                        {campaign.fundingSource === 'CORPORATE'
                          ? 'Corporate-funded'
                          : campaign.fundingSource === 'COMMUNITY'
                            ? 'Community-funded'
                            : 'Mixed-funded'}
                      </Badge>
                    )}
                  </div>
                  <h3 className="mt-3 text-xl font-bold tracking-tight text-ink-950">{campaign.title}</h3>
                  <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-ink-600">{campaign.description}</p>

                  <div className="mt-4 grid gap-3 sm:grid-cols-3">
                    <div className="rounded-xl border border-ink-100 bg-ink-50/60 p-3">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-ink-400">{t('home.reward')}</p>
                      <p className="mt-0.5 text-lg font-extrabold text-ink-950">{campaign.rewardLabel}</p>
                    </div>
                    <div className="rounded-xl border border-ink-100 bg-ink-50/60 p-3">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-ink-400">{t('home.passMark')}</p>
                      <p className="mt-0.5 text-lg font-extrabold text-ink-950">{campaign.passThreshold}%</p>
                    </div>
                    <div className="rounded-xl border border-ink-100 bg-ink-50/60 p-3">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-ink-400">{t('home.budgetLeft')}</p>
                      <p className="mt-0.5 text-lg font-extrabold text-ink-950">{formatMb(campaign.budget.availableMb)}</p>
                    </div>
                  </div>

                  <div className="mt-4">
                    <div className="mb-1.5 flex items-center justify-between text-[11px] text-ink-500">
                      <span>
                        {campaign.stats.capacityUsed} of {campaign.capacity} learner places used
                      </span>
                      <span>{capacityPct}%</span>
                    </div>
                    <ProgressBar value={campaign.stats.capacityUsed} max={campaign.capacity} />
                  </div>
                </div>

                <div className="flex flex-col justify-between gap-4 rounded-2xl border border-ink-100 bg-ink-50/50 p-4">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-ink-400">{t('home.sponsoredBy')}</p>
                    <p className="mt-1 flex items-center gap-2 text-sm font-semibold text-ink-800">
                      <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-white text-brand-700 ring-1 ring-ink-200">
                        <GraduationCap size={14} />
                      </span>
                      {campaign.sponsor.name}
                    </p>
                    <div className="mt-3 space-y-1.5 text-xs text-ink-600">
                      <p className="flex items-center gap-1.5">
                        <BookOpen size={13} className="text-ink-400" /> {t('home.oneLesson')}
                      </p>
                      <p className="flex items-center gap-1.5">
                        <ClipboardCheck size={13} className="text-ink-400" />{' '}
                        {t('home.questions', { count: campaign.postQuestionCount, threshold: campaign.passThreshold })}
                      </p>
                      <p className="flex items-center gap-1.5">
                        <Smartphone size={13} className="text-ink-400" /> {t('home.oneRewardPerPhone')}
                      </p>
                    </div>
                  </div>
                  <Link
                    to={`/campaigns/${campaign.id}`}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-ink-950 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-ink-900"
                  >
                    {t('home.openCampaign')} <ArrowRight size={15} />
                  </Link>
                </div>
              </div>
            </Card>
          );
        })}
      </section>

      {!learner && (
        <section className="mt-8 grid gap-5 lg:grid-cols-[1fr_380px]">
          <Card className="p-6">
            <h2 className="text-lg font-bold text-ink-900">How EduReward works</h2>
            <p className="mt-1 text-sm text-ink-500">
              Rewards follow verified outcomes, not app downloads or self-reported progress.
            </p>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              {STEPS.map((step, index) => (
                <div key={step.title} className="flex gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                    <step.icon size={17} />
                  </span>
                  <div>
                    <p className="text-sm font-bold text-ink-800">
                      {index + 1}. {step.title}
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-ink-500">{step.text}</p>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-6 grid gap-3 border-t border-ink-100 pt-5 text-xs text-ink-600 sm:grid-cols-3">
              <p className="flex items-start gap-2">
                <ShieldCheck size={15} className="mt-0.5 shrink-0 text-brand-600" />
                Answers are validated on the server. The browser cannot set a score or award a reward.
              </p>
              <p className="flex items-start gap-2">
                <Lock size={15} className="mt-0.5 shrink-0 text-brand-600" />
                A claim reserves budget inside a single database transaction, preventing overspend.
              </p>
              <p className="flex items-start gap-2">
                <Database size={15} className="mt-0.5 shrink-0 text-brand-600" />
                Reserve, issue, confirm and release events are written to an append-only ledger.
              </p>
            </div>
          </Card>
          <SignInCard />
        </section>
      )}
    </div>
  );
}
