import { useState } from 'react';
import { Landmark } from 'lucide-react';
import { api, ApiError } from '../services/api';
import { useI18n } from '../hooks/useI18n';
import { Alert, Badge, Button, Card } from '../components/ui';
import type { SponsorApplication } from '../types';

const INTERESTS = [
  { value: 'MATHEMATICS', label: 'Mathematics' },
  { value: 'COMBINED_SCIENCE', label: 'Combined Science' },
  { value: 'GEOGRAPHY', label: 'Geography' },
  { value: 'SCHOOLS', label: 'Schools / learner groups' },
  { value: 'DATA_REWARDS', label: 'Data rewards' },
  { value: 'FULL_CAMPAIGN', label: 'Whole campaign' },
];

export function BecomeSponsorPage() {
  const { t } = useI18n();
  const [form, setForm] = useState({
    organisationName: '',
    organisationType: 'Company',
    industry: '',
    contactName: '',
    officialEmail: '',
    phone: '',
    website: '',
    message: '',
    fundingCapacity: '',
  });
  const [interests, setInterests] = useState<string[]>(['DATA_REWARDS']);
  const [application, setApplication] = useState<SponsorApplication | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [statusReference, setStatusReference] = useState('');
  const [statusEmail, setStatusEmail] = useState('');
  const [statusApplication, setStatusApplication] = useState<SponsorApplication | null>(null);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [checkingStatus, setCheckingStatus] = useState(false);

  const update = (key: string, value: string) => setForm((current) => ({ ...current, [key]: value }));

  const submit = async () => {
    setError(null);
    setSubmitting(true);
    try {
      const result = await api.createSponsorApplication({
        organisationName: form.organisationName,
        organisationType: form.organisationType,
        industry: form.industry,
        contactName: form.contactName,
        officialEmail: form.officialEmail,
        phone: form.phone,
        website: form.website,
        message: form.message,
        interests,
        fundingCapacityCents: form.fundingCapacity ? Math.round(Number(form.fundingCapacity) * 100) : null,
      });
      setApplication(result.application);
    } catch (error) {
      setError(error instanceof ApiError ? error.message : 'Could not submit the application.');
    } finally {
      setSubmitting(false);
    }
  };

  const checkStatus = async () => {
    setStatusError(null);
    setCheckingStatus(true);
    try {
      const result = await api.sponsorApplicationStatus(statusReference, statusEmail);
      setStatusApplication(result.application);
    } catch (error) {
      setStatusApplication(null);
      setStatusError(error instanceof ApiError ? error.message : 'Could not find that application.');
    } finally {
      setCheckingStatus(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 pb-16 pt-6 sm:px-6">
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone="brand">
          <Landmark size={11} /> {t('nav.becomeSponsor')}
        </Badge>
        <Badge tone="slate">Prototype · no organisation verification</Badge>
      </div>
      <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-ink-950">{t('sponsor.apply.title')}</h1>
      <p className="mt-2 max-w-3xl text-sm leading-relaxed text-ink-600">{t('sponsor.apply.subtitle')}</p>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <Card className="p-5">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="label" htmlFor="sponsor-org">{t('sponsor.apply.organisation')}</label>
              <input id="sponsor-org" className="input" value={form.organisationName} onChange={(event) => update('organisationName', event.target.value)} />
            </div>
            <div>
              <label className="label" htmlFor="sponsor-type">{t('sponsor.apply.organisationType')}</label>
              <select id="sponsor-type" className="input" value={form.organisationType} onChange={(event) => update('organisationType', event.target.value)}>
                {['Company', 'Foundation', 'NGO', 'School network', 'Government'].map((option) => (
                  <option key={option} value={option}>{option}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="sponsor-industry">{t('sponsor.apply.industry')}</label>
              <input id="sponsor-industry" className="input" value={form.industry} onChange={(event) => update('industry', event.target.value)} />
            </div>
            <div>
              <label className="label" htmlFor="sponsor-contact">{t('sponsor.apply.contact')}</label>
              <input id="sponsor-contact" className="input" value={form.contactName} onChange={(event) => update('contactName', event.target.value)} />
            </div>
            <div>
              <label className="label" htmlFor="sponsor-email">{t('sponsor.apply.email')}</label>
              <input id="sponsor-email" className="input" value={form.officialEmail} onChange={(event) => update('officialEmail', event.target.value)} />
            </div>
            <div>
              <label className="label" htmlFor="sponsor-phone">{t('sponsor.apply.phone')}</label>
              <input id="sponsor-phone" className="input" value={form.phone} onChange={(event) => update('phone', event.target.value)} />
            </div>
            <div>
              <label className="label" htmlFor="sponsor-website">{t('sponsor.apply.website')}</label>
              <input id="sponsor-website" className="input" value={form.website} onChange={(event) => update('website', event.target.value)} />
            </div>
            <div>
              <label className="label" htmlFor="sponsor-capacity">{t('sponsor.apply.capacity')}</label>
              <input id="sponsor-capacity" className="input" inputMode="decimal" value={form.fundingCapacity} onChange={(event) => update('fundingCapacity', event.target.value)} />
            </div>
          </div>

          <fieldset className="mt-4">
            <legend className="label">{t('sponsor.apply.interests')}</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {INTERESTS.map((interest) => (
                <label key={interest.value} className="flex items-center gap-2 rounded-xl border border-ink-200 bg-white px-3 py-2 text-sm">
                  <input
                    type="checkbox"
                    checked={interests.includes(interest.value)}
                    onChange={(event) => {
                      setInterests((current) =>
                        event.target.checked
                          ? [...current, interest.value]
                          : current.filter((item) => item !== interest.value),
                      );
                    }}
                  />
                  {interest.label}
                </label>
              ))}
            </div>
          </fieldset>

          <div className="mt-4">
            <label className="label" htmlFor="sponsor-message">{t('sponsor.apply.message')}</label>
            <textarea id="sponsor-message" className="input min-h-24" value={form.message} onChange={(event) => update('message', event.target.value)} />
          </div>

          {error && <Alert tone="danger" className="mt-4">{error}</Alert>}
          <Button className="mt-4 w-full" onClick={submit} loading={submitting}>
            {t('sponsor.apply.submit')}
          </Button>
        </Card>

        <div className="space-y-4">
          {application && (
            <Card className="p-5">
              <p className="text-sm font-bold text-ink-900">{t('sponsor.apply.reference')}</p>
              <p className="mt-1 font-mono text-lg">{application.reference}</p>
              <Alert tone="success" className="mt-3">
                {application.status} · {t('sponsor.apply.subtitle')}
              </Alert>
            </Card>
          )}

          <Card className="p-5">
            <h2 className="text-lg font-bold text-ink-950">{t('sponsor.apply.statusTitle')}</h2>
            <div className="mt-3 space-y-3">
              <div>
                <label className="label" htmlFor="status-ref">{t('sponsor.apply.reference')}</label>
                <input id="status-ref" className="input" value={statusReference} onChange={(event) => setStatusReference(event.target.value)} />
              </div>
              <div>
                <label className="label" htmlFor="status-email">{t('sponsor.apply.email')}</label>
                <input id="status-email" className="input" value={statusEmail} onChange={(event) => setStatusEmail(event.target.value)} />
              </div>
              <Button variant="secondary" className="w-full" onClick={checkStatus} loading={checkingStatus}>
                {t('sponsor.apply.check')}
              </Button>
              {statusError && <Alert tone="danger">{statusError}</Alert>}
              {statusApplication && (
                <div className="rounded-xl border border-ink-200 bg-ink-50/60 p-3 text-sm">
                  <p className="font-bold text-ink-900">{statusApplication.organisationName}</p>
                  <p className="text-xs text-ink-500">{statusApplication.status}</p>
                  {statusApplication.reviewNote && (
                    <p className="mt-1 text-xs text-ink-600">{statusApplication.reviewNote}</p>
                  )}
                </div>
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
