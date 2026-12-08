import { useState } from 'react';
import type { FormEvent } from 'react';
import { ShieldCheck, Sparkles, UserRound } from 'lucide-react';
import type { Learner } from '../../types';
import { useLearner } from '../../hooks/useLearner';
import { Alert, Button } from '../../components/ui';

export function SignInCard({
  onSignedIn,
  compact,
}: {
  onSignedIn?: (learner: Learner) => void;
  compact?: boolean;
}) {
  const { signIn, signingIn } = useLearner();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [demoLoading, setDemoLoading] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    try {
      const learner = await signIn(name, phone);
      onSignedIn?.(learner);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not sign in.');
    }
  };

  const handleDemo = async () => {
    setError(null);
    setDemoLoading(true);
    try {
      const fresh = await signIn('Nyasha Mupfumi', '+263770000007');
      onSignedIn?.(fresh);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load the demo learner.');
    } finally {
      setDemoLoading(false);
    }
  };

  return (
    <div className={compact ? '' : 'card p-5 sm:p-6'}>
      <div className="mb-4 flex items-start gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
          <UserRound size={19} />
        </span>
        <div>
          <h3 className="text-sm font-bold text-ink-900">Learner sign-in</h3>
          <p className="mt-0.5 text-xs text-ink-500">
            Demo sign-in only. No OTP is sent in this prototype, so phone ownership is not proven. One reward per
            phone string per campaign.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        <div>
          <label className="label" htmlFor="learner-name">
            Full name
          </label>
          <input
            id="learner-name"
            className="input"
            placeholder="e.g. Tariro Ncube"
            value={name}
            onChange={(event) => setName(event.target.value)}
            autoComplete="name"
          />
        </div>
        <div>
          <label className="label" htmlFor="learner-phone">
            Mobile number
          </label>
          <input
            id="learner-phone"
            className="input"
            placeholder="+263 77 000 0001"
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            inputMode="tel"
            autoComplete="tel"
          />
        </div>
        {error && <Alert tone="danger">{error}</Alert>}
        <Button type="submit" className="w-full" loading={signingIn}>
          Continue
        </Button>
        <Button
          type="button"
          variant="secondary"
          className="w-full"
          loading={demoLoading}
          onClick={handleDemo}
        >
          <Sparkles size={15} />
          Use seeded demo learner (already passed)
        </Button>
      </form>

      <p className="mt-3 flex items-start gap-1.5 text-[11px] leading-relaxed text-ink-400">
        <ShieldCheck size={13} className="mt-0.5 shrink-0" />
        One reward per phone number per campaign. Scores and eligibility are validated by the server, never by the
        browser.
      </p>
    </div>
  );
}
