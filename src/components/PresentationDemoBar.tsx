import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { HandCoins, Landmark, MonitorPlay, RotateCcw, ShieldCheck, UserRound } from 'lucide-react';
import { api, ApiError } from '../services/api';
import { Badge, Button } from './ui';

type DemoRole = 'learner' | 'sponsor' | 'admin';
type Session = Awaited<ReturnType<typeof api.me>>;

const ROLE_LABEL: Record<DemoRole, string> = {
  learner: 'Learner',
  sponsor: 'Sponsor',
  admin: 'Admin',
};

export function PresentationDemoBar() {
  const [session, setSession] = useState<Session | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  const refresh = useCallback(async () => {
    try {
      const result = await api.me();
      setSession(result.demoMode ? result : null);
    } catch {
      setSession(null);
    }
  }, []);

  useEffect(() => {
    refresh();
    const onChange = () => refresh();
    window.addEventListener('edureward:auth-changed', onChange);
    return () => window.removeEventListener('edureward:auth-changed', onChange);
  }, [refresh]);

  if (!session?.demoMode) return null;

  const persistAndGo = (redirect: string, learner?: Session['learner']) => {
    if (learner) localStorage.setItem('edureward.learner', JSON.stringify(learner));
    else localStorage.removeItem('edureward.learner');
    window.location.assign(redirect);
  };

  const switchRole = async (role: DemoRole) => {
    setBusy(role);
    setError(null);
    try {
      const result = await api.switchDemoRole(role);
      persistAndGo(result.redirect, result.learner);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not switch the presentation role.');
      setBusy(null);
    }
  };

  const reset = async () => {
    if (!window.confirm('Reset all presentation data to the seeded demo state? This only works in presentation demo mode.')) {
      return;
    }
    setBusy('reset');
    setError(null);
    try {
      const result = await api.resetDemo();
      persistAndGo(window.location.pathname, result.learner);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not reset the presentation data.');
      setBusy(null);
    }
  };

  return (
    <div className="border-b border-amber-300 bg-amber-50">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-3 gap-y-2 px-4 py-2 sm:px-6">
        <Badge tone="amber">
          <MonitorPlay size={11} /> PRESENTATION DEMO MODE
        </Badge>
        <span className="text-[11px] font-semibold text-amber-900">
          Seeded records only · current role: {ROLE_LABEL[session.role as DemoRole] || session.role}
        </span>
        <div className="ml-auto flex flex-wrap items-center gap-1.5">
          <Button size="sm" variant={session.role === 'learner' ? 'primary' : 'ghost'} loading={busy === 'learner'} onClick={() => switchRole('learner')}>
            <UserRound size={13} /> Learner
          </Button>
          <Button size="sm" variant={session.role === 'sponsor' ? 'primary' : 'ghost'} loading={busy === 'sponsor'} onClick={() => switchRole('sponsor')}>
            <Landmark size={13} /> Sponsor
          </Button>
          <Button size="sm" variant="ghost" onClick={() => navigate('/community-fund')}>
            <HandCoins size={13} /> Community Fund
          </Button>
          <Button size="sm" variant={session.role === 'admin' ? 'primary' : 'ghost'} loading={busy === 'admin'} onClick={() => switchRole('admin')}>
            <ShieldCheck size={13} /> Admin
          </Button>
          <Button size="sm" variant="ghost" loading={busy === 'reset'} onClick={reset}>
            <RotateCcw size={13} /> Reset demo data
          </Button>
        </div>
        {error && <p className="w-full text-[11px] font-semibold text-rose-700">{error}</p>}
      </div>
    </div>
  );
}
