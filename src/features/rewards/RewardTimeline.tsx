import { Badge } from '../../components/ui';
import type { LedgerEvent } from '../../types';
import { EVENT_META } from '../../utils/status';
import { formatDateTime } from '../../utils/format';

export function RewardTimeline({ events }: { events: LedgerEvent[] }) {
  if (!events?.length) {
    return <p className="text-xs text-ink-400">No ledger events recorded yet.</p>;
  }
  return (
    <ol className="relative ml-1 space-y-3 border-l border-ink-200 pl-4">
      {events.map((event) => {
        const meta = EVENT_META[event.event_type] || {
          label: event.event_type,
          tone: 'slate' as const,
          description: '',
        };
        return (
          <li key={event.id} className="relative">
            <span className="absolute -left-[22px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-ink-300" />
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={meta.tone}>{meta.label}</Badge>
              <span className="text-[11px] text-ink-400">{formatDateTime(event.created_at)}</span>
              {event.amount_mb > 0 && (
                <span className="text-[11px] font-semibold text-ink-600">{event.amount_mb} MB</span>
              )}
            </div>
            {event.note && <p className="mt-1 text-xs leading-relaxed text-ink-600">{event.note}</p>}
            {event.provider_ref && (
              <p className="mt-0.5 font-mono text-[10px] text-ink-400">provider ref · {event.provider_ref}</p>
            )}
          </li>
        );
      })}
    </ol>
  );
}
