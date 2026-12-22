import { useEffect, useState } from 'react';
import { AlertTriangle, Trash2 } from 'lucide-react';
import { Modal } from '../../components/common/Modal';
import { TimePicker12h } from '../../components/common/TimePicker12h';
import { CATEGORY_META, DAY_NAMES } from '../../utils/constants';
import { detectRoutineActivityConflicts } from '../../utils/scheduleUtils';
import { formatDurationMinutes, formatTimeRange } from '../../utils/timeUtils';
import type {
  ActivityCategory,
  RoutineActivity,
  TimeFormatPreference,
  WeekdayIndex,
} from '../../types/models';
import { makeId } from '../../database/repository';

const WEEKDAY_ORDER: WeekdayIndex[] = [6, 0, 1, 2, 3, 4, 5];

interface RoutineActivityModalProps {
  open: boolean;
  onClose: () => void;
  templateId: string;
  initialActivity: RoutineActivity | null;
  defaultDays: WeekdayIndex[];
  allActivities: RoutineActivity[];
  timeFormat: TimeFormatPreference;
  onSave: (activity: RoutineActivity) => Promise<void>;
  onDelete?: (id: string) => Promise<void>;
}

export function RoutineActivityModal({
  open,
  onClose,
  templateId,
  initialActivity,
  defaultDays,
  allActivities,
  timeFormat,
  onSave,
  onDelete,
}: RoutineActivityModalProps) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ActivityCategory>('independent_study');
  const [startMinutes, setStartMinutes] = useState(360);
  const [endMinutes, setEndMinutes] = useState(420);
  const [daysOfWeek, setDaysOfWeek] = useState<WeekdayIndex[]>(defaultDays);
  const [isStudyWindow, setIsStudyWindow] = useState(true);
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (initialActivity) {
      setTitle(initialActivity.title);
      setCategory(initialActivity.category);
      setStartMinutes(initialActivity.startMinutes);
      setEndMinutes(initialActivity.endMinutes);
      setDaysOfWeek([...initialActivity.daysOfWeek]);
      setIsStudyWindow(initialActivity.isStudyWindow);
      setNotes(initialActivity.notes ?? '');
    } else {
      setTitle('');
      setCategory('independent_study');
      setStartMinutes(360);
      setEndMinutes(420);
      setDaysOfWeek([...defaultDays]);
      setIsStudyWindow(true);
      setNotes('');
    }
    setError(null);
  }, [open, initialActivity, defaultDays]);

  const toggleDay = (d: WeekdayIndex) => {
    setDaysOfWeek((prev) =>
      prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d]
    );
  };

  const overlaps =
    endMinutes > startMinutes && daysOfWeek.length > 0
      ? detectRoutineActivityConflicts(
          {
            id: initialActivity?.id,
            templateId,
            title,
            category,
            startMinutes,
            endMinutes,
            daysOfWeek,
            isStudyWindow,
            notes,
            displayOrder: initialActivity?.displayOrder ?? 99,
          },
          allActivities
        )
      : [];

  const handleSubmit = async () => {
    if (!title.trim()) {
      setError('Please enter an activity title.');
      return;
    }
    if (endMinutes <= startMinutes) {
      setError('End time must be after start time.');
      return;
    }
    if (daysOfWeek.length === 0) {
      setError('Select at least one weekday for this activity.');
      return;
    }
    setSaving(true);
    try {
      await onSave({
        id: initialActivity?.id ?? makeId('ract'),
        templateId,
        title: title.trim(),
        category,
        startMinutes,
        endMinutes,
        daysOfWeek,
        isStudyWindow:
          category === 'independent_study' || category === 'model_test' ? isStudyWindow : false,
        notes: notes.trim(),
        displayOrder: initialActivity?.displayOrder ?? allActivities.length + 1,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initialActivity ? 'Edit Routine Activity' : 'Add Routine Activity'}
      subtitle="Times are always saved and shown using the 12-hour clock."
      footer={
        <div className="flex w-full items-center justify-between gap-2">
          <div>
            {initialActivity && onDelete && (
              <button
                type="button"
                onClick={async () => {
                  await onDelete(initialActivity.id);
                  onClose();
                }}
                className="flex h-10 items-center gap-1.5 rounded-xl px-3 text-sm font-medium text-[#C75C5C] hover:bg-[#FDEEEF] dark:hover:bg-[#3A2022]"
              >
                <Trash2 className="h-4 w-4" />
                <span>Delete</span>
              </button>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="h-10 rounded-xl border border-[var(--sn-border)] px-4 text-sm font-medium text-[var(--sn-ink)] hover:bg-[var(--sn-surface-subtle)]"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={handleSubmit}
              className="h-10 rounded-xl bg-[var(--sn-primary)] px-4 text-sm font-semibold text-white hover:bg-[var(--sn-primary-deep)] disabled:opacity-60"
            >
              {saving ? 'Saving…' : 'Save Activity'}
            </button>
          </div>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="space-y-1.5">
          <label htmlFor="ract-title" className="block text-xs font-medium text-[var(--sn-ink-muted)]">
            Activity name
          </label>
          <input
            id="ract-title"
            type="text"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              setError(null);
            }}
            placeholder="e.g., Study Session 1, Prayer / Snacks"
            className="h-11 w-full rounded-xl border border-[var(--sn-border)] bg-[var(--sn-surface)] px-3.5 text-sm text-[var(--sn-ink)] placeholder:text-[var(--sn-ink-muted)] focus:border-[var(--sn-primary)]"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="ract-cat" className="block text-xs font-medium text-[var(--sn-ink-muted)]">
            Category
          </label>
          <select
            id="ract-cat"
            value={category}
            onChange={(e) => {
              const next = e.target.value as ActivityCategory;
              setCategory(next);
              setIsStudyWindow(next === 'independent_study' || next === 'model_test');
            }}
            className="h-11 w-full rounded-xl border border-[var(--sn-border)] bg-[var(--sn-surface)] px-3.5 text-sm text-[var(--sn-ink)] focus:border-[var(--sn-primary)]"
          >
            {(Object.keys(CATEGORY_META) as ActivityCategory[]).map((cat) => (
              <option key={cat} value={cat}>
                {CATEGORY_META[cat].label}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <TimePicker12h
            id="ract-start"
            label="Start time"
            valueMinutes={startMinutes}
            onChange={(m) => {
              setStartMinutes(m);
              setError(null);
            }}
          />
          <TimePicker12h
            id="ract-end"
            label="End time"
            valueMinutes={endMinutes}
            onChange={(m) => {
              setEndMinutes(m);
              setError(null);
            }}
            allowEndOfDay
          />
        </div>

        {endMinutes > startMinutes && (
          <p className="text-xs text-[var(--sn-ink-muted)] tabular-nums">
            {formatTimeRange(startMinutes, endMinutes, timeFormat)} ·{' '}
            {formatDurationMinutes(endMinutes - startMinutes)}
          </p>
        )}

        <div className="space-y-1.5">
          <span className="block text-xs font-medium text-[var(--sn-ink-muted)]">
            Applies on weekdays
          </span>
          <div className="flex flex-wrap gap-1.5">
            {WEEKDAY_ORDER.map((d) => {
              const selected = daysOfWeek.includes(d);
              return (
                <button
                  key={d}
                  type="button"
                  onClick={() => toggleDay(d)}
                  className={`h-9 min-w-[48px] rounded-xl px-2.5 text-xs font-semibold transition-colors ${
                    selected
                      ? 'bg-[var(--sn-primary)] text-white'
                      : 'border border-[var(--sn-border)] bg-[var(--sn-surface)] text-[var(--sn-ink-muted)] hover:text-[var(--sn-ink)]'
                  }`}
                >
                  {DAY_NAMES[d].short}
                </button>
              );
            })}
          </div>
          <div className="flex flex-wrap gap-2 pt-1 text-xs">
            <button
              type="button"
              onClick={() => setDaysOfWeek([0, 1, 2, 3, 4, 5, 6])}
              className="text-[var(--sn-primary-deep)] hover:underline"
            >
              Every day
            </button>
            <button
              type="button"
              onClick={() => setDaysOfWeek([6, 1, 2])}
              className="text-[var(--sn-primary-deep)] hover:underline"
            >
              Teacher days (Sat, Mon, Tue)
            </button>
            <button
              type="button"
              onClick={() => setDaysOfWeek([0, 3, 4, 5])}
              className="text-[var(--sn-primary-deep)] hover:underline"
            >
              Regular days (Sun, Wed, Thu, Fri)
            </button>
          </div>
        </div>

        {(category === 'independent_study' || category === 'model_test') && (
          <label className="flex items-center gap-2.5 text-sm text-[var(--sn-ink)] cursor-pointer">
            <input
              type="checkbox"
              checked={isStudyWindow}
              onChange={(e) => setIsStudyWindow(e.target.checked)}
              className="h-4 w-4 rounded accent-[var(--sn-primary)]"
            />
            <span>Mark as schedulable study window in Weekly Planner</span>
          </label>
        )}

        <div className="space-y-1.5">
          <label htmlFor="ract-notes" className="block text-xs font-medium text-[var(--sn-ink-muted)]">
            Notes (optional)
          </label>
          <textarea
            id="ract-notes"
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Optional context for this time block"
            className="w-full rounded-xl border border-[var(--sn-border)] bg-[var(--sn-surface)] px-3.5 py-2.5 text-sm text-[var(--sn-ink)] placeholder:text-[var(--sn-ink-muted)] focus:border-[var(--sn-primary)]"
          />
        </div>

        {overlaps.length > 0 && (
          <div className="flex items-start gap-2.5 rounded-xl border border-[#E6B86A] bg-[#FDF5E6] px-3.5 py-2.5 text-xs text-[#8C6119] dark:bg-[#362B1A] dark:text-[#E6B86A] dark:border-[#5C4624]">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <p className="font-semibold">Overlaps existing routine activity</p>
              <p className="mt-0.5">
                Conflicts with: {overlaps.map((o) => `${o.title} (${formatTimeRange(o.startMinutes, o.endMinutes, timeFormat)})`).join(', ')}
              </p>
            </div>
          </div>
        )}

        {error && (
          <p className="rounded-xl bg-[#FDEEEF] px-3.5 py-2.5 text-xs font-medium text-[#B84A4A] dark:bg-[#3A2022] dark:text-[#EB8A8A]">
            {error}
          </p>
        )}
      </div>
    </Modal>
  );
}
