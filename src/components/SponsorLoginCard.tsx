import { useState } from 'react';
import { Landmark } from 'lucide-react';
import { api } from '../services/api';
import { Alert, Button, Card } from './ui';

export function SponsorLoginCard({ onSuccess }: { onSuccess: () => void }) {
  const [email, setEmail] = useState('partnerships@example.org');
  const [accessCode, setAccessCode] = useState('sponsor-demo');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    setError(null);
    setLoading(true);
    try {
      await api.sponsorLogin(email, accessCode);
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sponsor sign-in failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="mx-auto max-w-md p-6">
      <div className="flex items-center gap-2">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
          <Landmark size={19} />
        </span>
        <div>
          <h1 className="text-lg font-bold text-ink-950">Sponsor sign-in</h1>
          <p className="text-xs text-ink-500">Demo sponsor: partnerships@example.org / sponsor-demo</p>
        </div>
      </div>
      <div className="mt-4 space-y-3">
        <div>
          <label className="label" htmlFor="sponsor-login-email">Sponsor email</label>
          <input id="sponsor-login-email" className="input" value={email} onChange={(event) => setEmail(event.target.value)} />
        </div>
        <div>
          <label className="label" htmlFor="sponsor-login-code">Access code</label>
          <input id="sponsor-login-code" className="input" value={accessCode} onChange={(event) => setAccessCode(event.target.value)} />
        </div>
        {error && <Alert tone="danger">{error}</Alert>}
        <Button className="w-full" onClick={submit} loading={loading}>Sign in</Button>
        <p className="text-[11px] text-ink-400">
          Sponsor sessions are cookie-based and scoped to the signed-in sponsor. Approved organisations receive their own access code.
        </p>
      </div>
    </Card>
  );
}
