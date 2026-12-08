import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import { Alert, Button, Card, Spinner } from '../components/ui';
import type { Campaign } from '../types';

export function SponsorCampaignCreatePage() {
  const navigate = useNavigate();
  const [authState, setAuthState] = useState<'unknown' | 'in' | 'out'>('unknown');
  const [form, setForm] = useState({
    title: '',
    description: '',
    subjectKey: 'MATHEMATICS' as 'MATHEMATICS' | 'COMBINED_SCIENCE' | 'GEOGRAPHY',
    topic: '',
    rewardMb: 50,
    capacity: 100,
    budgetMb: 5000,
    passThreshold: 60,
    preQuestionCount: 6,
    postQuestionCount: 10,
  });
  const [languages, setLanguages] = useState<string[]>(['en', 'sn', 'nd']);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    api
      .me()
      .then((result) => setAuthState(result.role === 'sponsor' ? 'in' : 'out'))
      .catch(() => setAuthState('out'));
  }, []);

  if (authState === 'unknown') return <Spinner label="Checking sponsor session…" />;
  if (authState === 'out') {
    return (
      <div className="mx-auto max-w-md px-4 py-10">
        <Alert tone="warning" title="Sponsor sign-in required">
          Sign in from the sponsor dashboard to create a campaign.
        </Alert>
      </div>
    );
  }

  const submit = async () => {
    setError(null);
    setSubmitting(true);
    try {
      const result = await api.createSponsorCampaign({
        title: form.title,
        description: form.description,
        subjectKey: form.subjectKey,
        topic: form.topic,
        rewardMb: Number(form.rewardMb),
        capacity: Number(form.capacity),
        budgetMb: Number(form.budgetMb),
        passThreshold: Number(form.passThreshold),
        preQuestionCount: Number(form.preQuestionCount),
        postQuestionCount: Number(form.postQuestionCount),
        languages: languages as ('en' | 'sn' | 'nd')[],
      });
      navigate(`/sponsor`);
      return result.campaign as Campaign;
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Could not create the campaign.');
    } finally {
      setSubmitting(false);
    }
  };

  const update = (key: string, value: string | number) => setForm((current) => ({ ...current, [key]: value }));

  return (
    <div className="mx-auto max-w-3xl px-4 pb-16 pt-6 sm:px-6">
      <h1 className="text-2xl font-extrabold tracking-tight text-ink-950">Create campaign</h1>
      <p className="mt-1 text-sm text-ink-500">
        Lesson and assessment templates are subject-aligned and marked for human curriculum review. Data budgets are illustrative until provider pricing is confirmed.
      </p>
      <Card className="mt-5 p-5">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="label" htmlFor="campaign-title">Campaign title</label>
            <input id="campaign-title" className="input" value={form.title} onChange={(event) => update('title', event.target.value)} />
          </div>
          <div>
            <label className="label" htmlFor="campaign-subject">Subject</label>
            <select id="campaign-subject" className="input" value={form.subjectKey} onChange={(event) => update('subjectKey', event.target.value)}>
              <option value="MATHEMATICS">Mathematics</option>
              <option value="COMBINED_SCIENCE">Combined Science</option>
              <option value="GEOGRAPHY">Geography</option>
            </select>
          </div>
          <div>
            <label className="label" htmlFor="campaign-topic">Topic</label>
            <input id="campaign-topic" className="input" value={form.topic} onChange={(event) => update('topic', event.target.value)} />
          </div>
          <div className="sm:col-span-2">
            <label className="label" htmlFor="campaign-description">Description</label>
            <textarea id="campaign-description" className="input min-h-24" value={form.description} onChange={(event) => update('description', event.target.value)} />
          </div>
          <div>
            <label className="label" htmlFor="campaign-reward">Reward MB</label>
            <input id="campaign-reward" className="input" inputMode="numeric" value={form.rewardMb} onChange={(event) => update('rewardMb', event.target.value)} />
          </div>
          <div>
            <label className="label" htmlFor="campaign-capacity">Capacity</label>
            <input id="campaign-capacity" className="input" inputMode="numeric" value={form.capacity} onChange={(event) => update('capacity', event.target.value)} />
          </div>
          <div>
            <label className="label" htmlFor="campaign-budget">Budget MB</label>
            <input id="campaign-budget" className="input" inputMode="numeric" value={form.budgetMb} onChange={(event) => update('budgetMb', event.target.value)} />
          </div>
          <div>
            <label className="label" htmlFor="campaign-threshold">Pass threshold (%)</label>
            <input id="campaign-threshold" className="input" inputMode="numeric" value={form.passThreshold} onChange={(event) => update('passThreshold', event.target.value)} />
          </div>
          <div>
            <label className="label" htmlFor="campaign-pre">Pre-assessment questions</label>
            <input id="campaign-pre" className="input" inputMode="numeric" value={form.preQuestionCount} onChange={(event) => update('preQuestionCount', event.target.value)} />
          </div>
          <div>
            <label className="label" htmlFor="campaign-post">Post-assessment questions</label>
            <input id="campaign-post" className="input" inputMode="numeric" value={form.postQuestionCount} onChange={(event) => update('postQuestionCount', event.target.value)} />
          </div>
        </div>
        <fieldset className="mt-4">
          <legend className="label">Supported languages</legend>
          <div className="grid gap-2 sm:grid-cols-3">
            {[
              { value: 'en', label: 'English' },
              { value: 'sn', label: 'Shona' },
              { value: 'nd', label: 'Ndebele' },
            ].map((language) => (
              <label key={language.value} className="flex items-center gap-2 rounded-xl border border-ink-200 bg-white px-3 py-2 text-sm">
                <input
                  type="checkbox"
                  checked={languages.includes(language.value)}
                  onChange={(event) => {
                    setLanguages((current) =>
                      event.target.checked
                        ? [...current, language.value]
                        : current.filter((item) => item !== language.value),
                    );
                  }}
                />
                {language.label}
              </label>
            ))}
          </div>
        </fieldset>
        {error && <Alert tone="danger" className="mt-4">{error}</Alert>}
        <Button className="mt-4 w-full" onClick={submit} loading={submitting}>
          Create campaign
        </Button>
      </Card>
    </div>
  );
}
