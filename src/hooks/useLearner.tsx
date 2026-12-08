import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import type { Learner } from '../types';
import { api, ApiError } from '../services/api';

const STORAGE_KEY = 'edureward.learner';

interface LearnerContextValue {
  learner: Learner | null;
  signingIn: boolean;
  signIn: (name: string, phone: string) => Promise<Learner>;
  useDemoLearner: () => Promise<Learner>;
  signOut: () => void;
}

const LearnerContext = createContext<LearnerContextValue | null>(null);

const DEMO_LEARNER = { name: 'Nyasha Mupfumi', phone: '+263770000007' };

export function LearnerProvider({ children }: { children: ReactNode }) {
  const [learner, setLearner] = useState<Learner | null>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? (JSON.parse(raw) as Learner) : null;
    } catch {
      return null;
    }
  });
  const [signingIn, setSigningIn] = useState(false);

  const persist = useCallback((next: Learner | null) => {
    setLearner(next);
    if (next) localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    else localStorage.removeItem(STORAGE_KEY);
    // Let session-aware chrome (e.g. the presentation demo bar) re-read /auth/me.
    window.dispatchEvent(new Event('edureward:auth-changed'));
  }, []);

  // A demo reset wipes seed data; drop a stale local session instead of failing later.
  useEffect(() => {
    if (!learner) return;
    let cancelled = false;
    api
      .learner(learner.id)
      .then(({ learner: fresh }) => {
        if (!cancelled) persist(fresh);
      })
      .catch((err) => {
        // Network failures are expected while offline. Only a server-confirmed
        // missing learner (for example after a demo reset) should sign out.
        if (!cancelled && err instanceof ApiError && err.status === 404) persist(null);
      });
    return () => {
      cancelled = true;
    };
    // Intentionally only on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const signIn = useCallback(
    async (name: string, phone: string) => {
      setSigningIn(true);
      try {
        const { learner: next } = await api.login(name, phone);
        persist(next);
        return next;
      } finally {
        setSigningIn(false);
      }
    },
    [persist],
  );

  const useDemoLearner = useCallback(async () => {
    const { learner: next } = await api.login(DEMO_LEARNER.name, DEMO_LEARNER.phone);
    persist(next);
    return next;
  }, [persist]);

  const value = useMemo(
    () => ({ learner, signingIn, signIn, useDemoLearner, signOut: () => persist(null) }),
    [learner, signingIn, signIn, useDemoLearner, persist],
  );

  return <LearnerContext.Provider value={value}>{children}</LearnerContext.Provider>;
}

export function useLearner() {
  const context = useContext(LearnerContext);
  if (!context) throw new Error('useLearner must be used inside LearnerProvider');
  return context;
}
