import { Link } from 'react-router-dom';
import { Download, WifiOff } from 'lucide-react';
import { useBackendStatus } from '../hooks/useBackendStatus';

export function OfflineBanner() {
  const { online } = useBackendStatus();
  if (online) return null;
  return (
    <div role="status" aria-live="polite" className="border-b border-amber-200 bg-amber-50">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-2 gap-y-1 px-4 py-2.5 text-xs text-amber-900 sm:px-6">
        <WifiOff size={14} className="shrink-0 text-amber-600" />
        <span className="font-semibold">You are offline. Your downloaded lessons are still available.</span>
        <span className="text-amber-800/80">Assessments and rewards need an internet connection.</span>
        <Link
          to="/downloads"
          className="ml-auto inline-flex items-center gap-1 rounded-lg bg-amber-100 px-2 py-1 font-bold text-amber-900 hover:bg-amber-200"
        >
          <Download size={12} /> My downloaded lessons
        </Link>
      </div>
    </div>
  );
}
