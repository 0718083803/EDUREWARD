import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';

type BackendState = 'checking' | 'online' | 'offline';

interface BackendStatusValue {
  status: BackendState;
  online: boolean;
  checking: boolean;
  lastChecked: string | null;
  refresh: () => Promise<void>;
}

const BackendStatusContext = createContext<BackendStatusValue | null>(null);

export function BackendStatusProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<BackendState>('checking');
  const [lastChecked, setLastChecked] = useState<string | null>(null);
  const inFlight = useRef(false);

  const refresh = useCallback(async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 3500);
    try {
      const response = await fetch('/api/health', {
        cache: 'no-store',
        signal: controller.signal,
        headers: { Accept: 'application/json' },
      });
      setStatus(response.ok ? 'online' : 'offline');
    } catch {
      setStatus('offline');
    } finally {
      window.clearTimeout(timeout);
      setLastChecked(new Date().toISOString());
      inFlight.current = false;
    }
  }, []);

  useEffect(() => {
    void refresh();
    const interval = window.setInterval(() => {
      if (document.visibilityState !== 'hidden') void refresh();
    }, status === 'offline' ? 8000 : 15000);

    const handleOnline = () => void refresh();
    const handleOffline = () => setStatus('offline');
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') void refresh();
    };
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [refresh, status]);

  const value = useMemo(
    () => ({
      status,
      online: status !== 'offline',
      checking: status === 'checking',
      lastChecked,
      refresh,
    }),
    [status, lastChecked, refresh],
  );

  return <BackendStatusContext.Provider value={value}>{children}</BackendStatusContext.Provider>;
}

export function useBackendStatus() {
  const context = useContext(BackendStatusContext);
  if (!context) throw new Error('useBackendStatus must be used inside BackendStatusProvider');
  return context;
}
