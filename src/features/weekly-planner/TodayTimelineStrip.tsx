import { useEffect, useState } from 'react';
import { ChevronDown, ChevronUp, Clock3 } from 'lucide-react';
import { CATEGORY_META } from '../../utils/constants';
import { getCurrentAndNextActivity } from '../../utils/scheduleUtils';
import {
  formatDurationMinutes,
  formatMinutesToTime,
  formatReadableDate,
  formatTimeRange,
  getGreeting,
  getLocalMinutesNow,
} from '../../utils/timeUtils';
import type { RoutineActivity, TimeFormatPreference } from '../../types/models';

interface TodayTimelineStripProps {
  displayName: string;
  todayKey: string;
  todayRoutine: RoutineActivity[];
  plannedMinutes: number;
  actualFocusedMinutes: number;
  completedSessions: number;
  remainingSessions: number;
  timeFormat: TimeFormatPreference;
}

export function TodayTimelineStrip({
  displayName,
  todayKey,
  todayRoutine,
  plannedMinutes,
  actualFocusedMinutes,
  completedSessions,
  remainingSessions,
  timeFormat,
}: TodayTimelineStripProps) {
  const [now, setNow] = useState(() => new Date());
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 30000);
    return () => window.clearInterval(id);
  }, []);

  const nowMinutes = getLocalMinutesNow(now);
  const { current, next, minutesRemaining, progressPercent } = getCurrentAndNextActivity(
    todayRoutine,
    nowMinutes
  );

  return (
    <section className="card-surface rounded-[22px] p-5 sm:p-6">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
        {/* Greeting + Live Activity */}
        <div className="space-y-2 min-w-0">
          <p className="text-xs font-medium text-[var(--sn-ink-muted)] tabular-nums">
            {formatReadableDate(todayKey)} · {formatMinutesToTime(nowMinutes, timeFormat)}
          </p>
          <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[var(--sn-ink)] text-balance">
            {getGreeting(now)}, {displayName || 'Student'}
          </h2>
          {current ? (
            <div className="space-y-2 pt-1">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm">
                <span className="font-semibold text-[var(--sn-primary-deep)]">
                  Now: {current.title}
                </span>
                <span className="text-[var(--sn-ink-muted)] tabular-nums">
                  {formatTimeRange(current.startMinutes, current.endMinutes, timeFormat)} · {formatDurationMinutes(minutesRemaining)} left
                </span>
              </div>
              <div className="h-1.5 w-full max-w-sm overflow-hidden rounded-full bg-[var(--sn-primary-soft)]">
                <div
                  className="h-full rounded-full bg-[var(--sn-primary)] transition-all duration-500"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
              {next && (
                <p className="text-xs text-[var(--sn-ink-muted)] tabular-nums">
                  Up next: <span className="font-medium text-[var(--sn-ink)]">{next.title}</span> at{' '}
                  {formatMinutesToTime(next.startMinutes, timeFormat)}
                </p>
              )}
            </div>
          ) : (
            <p className="text-sm text-[var(--sn-ink-muted)]">
              No active routine block right now.
            </p>
          )}
        </div>

        {/* Today Compact Real Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 lg:gap-6 shrink-0 border-t border-[var(--sn-border)] pt-4 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-6">
          <div>
            <p className="text-[11px] font-medium text-[var(--sn-ink-muted)]">Planned</p>
            <p className="mt-0.5 text-lg font-bold tabular-nums text-[var(--sn-ink)]">
              {formatDurationMinutes(plannedMinutes)}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-medium text-[var(--sn-ink-muted)]">Focused</p>
            <p className="mt-0.5 text-lg font-bold tabular-nums text-[var(--sn-primary-deep)]">
              {formatDurationMinutes(actualFocusedMinutes)}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-medium text-[var(--sn-ink-muted)]">Completed</p>
            <p className="mt-0.5 text-lg font-bold tabular-nums text-[var(--sn-ink)]">
              {completedSessions}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-medium text-[var(--sn-ink-muted)]">Remaining</p>
            <p className="mt-0.5 text-lg font-bold tabular-nums text-[var(--sn-ink)]">
              {remainingSessions}
            </p>
          </div>
        </div>
      </div>

      {/* Expandable Live Vertical Timeline */}
      <div className="mt-4 pt-3 border-t border-[var(--sn-border)]">
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="flex items-center gap-1.5 text-xs font-semibold text-[var(--sn-primary-deep)] hover:underline"
        >
          <Clock3 className="h-3.5 w-3.5" />
          <span>{expanded ? 'Hide today’s full timeline' : 'View today’s live routine timeline'}</span>
          {expanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
        </button>

        {expanded && (
          <div className="mt-3 space-y-1.5">
            {todayRoutine.map((act) => {
              const isPast = nowMinutes >= act.endMinutes;
              const isActive = nowMinutes >= act.startMinutes && nowMinutes < act.endMinutes;
              const meta = CATEGORY_META[act.category];
              return (
                <div
                  key={act.id}
                  className={`flex items-center justify-between gap-3 rounded-xl px-3 py-2 text-xs ${
                    isActive
                      ? 'bg-[var(--sn-primary-soft)] text-[var(--sn-primary-deep)] font-semibold'
                      : isPast
                        ? 'text-[var(--sn-ink-muted)] opacity-65'
                        : 'text-[var(--sn-ink)]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="h-2 w-2 rounded-full shrink-0"
                      style={{ backgroundColor: meta.dotColor }}
                    />
                    <span className="truncate">{act.title}</span>
                  </div>
                  <div className="flex items-center gap-3 shrink-0 tabular-nums">
                    <span>{formatTimeRange(act.startMinutes, act.endMinutes, timeFormat)}</span>
                    <span className="hidden sm:inline text-[11px]">
                      {isActive ? 'Now' : isPast ? 'Past' : 'Upcoming'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
