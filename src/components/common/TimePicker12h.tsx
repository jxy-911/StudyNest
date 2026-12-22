import { minutesToParts, partsToMinutes } from '../../utils/timeUtils';

interface TimePicker12hProps {
  label: string;
  valueMinutes: number;
  onChange: (minutes: number) => void;
  allowEndOfDay?: boolean;
  id?: string;
}

const HOURS_12 = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
const MINUTES_STEP = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55];

/**
 * Strict 12-hour AM/PM time picker component.
 * Never exposes 24-hour input controls in the normal UI.
 */
export function TimePicker12h({
  label,
  valueMinutes,
  onChange,
  allowEndOfDay = false,
  id,
}: TimePicker12hProps) {
  const isEndMidnight = allowEndOfDay && valueMinutes === 1440;
  const parts = isEndMidnight
    ? { hour12: 12, minute: 0, period: 'AM' as const }
    : minutesToParts(valueMinutes);

  const minuteOptions = MINUTES_STEP.includes(parts.minute)
    ? MINUTES_STEP
    : [...MINUTES_STEP, parts.minute].sort((a, b) => a - b);

  const emit = (hour12: number, minute: number, period: 'AM' | 'PM') => {
    const mins = partsToMinutes(hour12, minute, period);
    if (allowEndOfDay && mins === 0 && hour12 === 12 && minute === 0 && period === 'AM') {
      onChange(1440);
      return;
    }
    onChange(mins);
  };

  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-xs font-medium text-[var(--sn-ink-muted)]">
        {label}
      </label>
      <div className="flex items-center gap-1.5">
        <select
          id={id}
          aria-label={`${label} hour`}
          value={parts.hour12}
          onChange={(e) => emit(Number(e.target.value), parts.minute, parts.period)}
          className="h-10 min-w-[64px] rounded-xl border border-[var(--sn-border)] bg-[var(--sn-surface)] px-2.5 text-sm font-medium tabular-nums text-[var(--sn-ink)] focus:border-[var(--sn-primary)]"
        >
          {HOURS_12.map((h) => (
            <option key={h} value={h}>
              {h}
            </option>
          ))}
        </select>
        <span className="text-sm font-semibold text-[var(--sn-ink-muted)]">:</span>
        <select
          aria-label={`${label} minute`}
          value={parts.minute}
          onChange={(e) => emit(parts.hour12, Number(e.target.value), parts.period)}
          className="h-10 min-w-[64px] rounded-xl border border-[var(--sn-border)] bg-[var(--sn-surface)] px-2.5 text-sm font-medium tabular-nums text-[var(--sn-ink)] focus:border-[var(--sn-primary)]"
        >
          {minuteOptions.map((m) => (
            <option key={m} value={m}>
              {m.toString().padStart(2, '0')}
            </option>
          ))}
        </select>
        <div
          role="group"
          aria-label={`${label} AM or PM`}
          className="flex h-10 overflow-hidden rounded-xl border border-[var(--sn-border)] bg-[var(--sn-surface-subtle)] p-0.5"
        >
          {(['AM', 'PM'] as const).map((p) => {
            const active = parts.period === p;
            return (
              <button
                key={p}
                type="button"
                onClick={() => emit(parts.hour12, parts.minute, p)}
                className={`min-w-[44px] rounded-[9px] px-2 text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-[var(--sn-primary)] text-white shadow-sm'
                    : 'text-[var(--sn-ink-muted)] hover:text-[var(--sn-ink)]'
                }`}
              >
                {p}
              </button>
            );
          })}
        </div>
      </div>
      {allowEndOfDay && isEndMidnight && (
        <p className="text-[11px] text-[var(--sn-ink-muted)]">12:00 AM (end of day)</p>
      )}
    </div>
  );
}
