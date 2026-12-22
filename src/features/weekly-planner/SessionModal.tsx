import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Check,
  Trash2,
} from 'lucide-react';
import { Modal } from '../../components/common/Modal';
import { TimePicker12h } from '../../components/common/TimePicker12h';
import { makeId } from '../../database/repository';
import { CHAPTER_STATUS_META, PRIORITY_META } from '../../utils/constants';
import {
  detectSessionConflicts,
  getRoutineForDay,
  getStudyWindowsForDay,
  getWeekdayIndex,
} from '../../utils/scheduleUtils';
import { formatDurationMinutes, formatTimeRange } from '../../utils/timeUtils';
import type {
  Chapter,
  ChapterStatus,
  PlannedSession,
  Priority,
  RoutineActivity,
  Subject,
  TimeFormatPreference,
} from '../../types/models';

interface SessionModalProps {
  open: boolean;
  onClose: () => void;
  defaultDate: string;
  initialSession: PlannedSession | null;
  preselectSubjectId?: string;
  preselectChapterId?: string;
  subjects: Subject[];
  chapters: Chapter[];
  routineActivities: RoutineActivity[];
  activeTemplateId: string;
  existingSessions: PlannedSession[];
  timeFormat: TimeFormatPreference;
  onSave: (session: PlannedSession) => Promise<void>;
  onDelete?: (id: string) => Promise<void>;
}

export function SessionModal({
  open,
  onClose,
  defaultDate,
  initialSession,
  preselectSubjectId,
  preselectChapterId,
  subjects,
  chapters,
  routineActivities,
  activeTemplateId,
  existingSessions,
  timeFormat,
  onSave,
  onDelete,
}: SessionModalProps) {
  const [date, setDate] = useState(defaultDate);
  const [startMinutes, setStartMinutes] = useState(360);
  const [endMinutes, setEndMinutes] = useState(450);
  const [subjectId, setSubjectId] = useState('');
  const [selectedChapterIds, setSelectedChapterIds] = useState<string[]>([]);
  const [category, setCategory] = useState<PlannedSession['category']>('independent_study');
  const [priority, setPriority] = useState<Priority>('medium');
  const [notes, setNotes] = useState('');
  const [chapterPriorityFilter, setChapterPriorityFilter] = useState<Priority | 'all'>('all');
  const [chapterStatusFilter, setChapterStatusFilter] = useState<ChapterStatus | 'all'>('all');
  const [chapterSearch, setChapterSearch] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (initialSession) {
      setDate(initialSession.date);
      setStartMinutes(initialSession.startMinutes);
      setEndMinutes(initialSession.endMinutes);
      setSubjectId(initialSession.subjectId);
      setSelectedChapterIds([...initialSession.chapterIds]);
      setCategory(initialSession.category);
      setPriority(initialSession.priority);
      setNotes(initialSession.notes);
    } else {
      setDate(defaultDate);
      const wd = getWeekdayIndex(defaultDate);
      const windows = getStudyWindowsForDay(routineActivities, activeTemplateId, wd);
      const firstWin = windows[0];
      setStartMinutes(firstWin ? firstWin.startMinutes : 360);
      setEndMinutes(firstWin ? Math.min(firstWin.endMinutes, firstWin.startMinutes + 90) : 450);
      const defaultSubj = preselectSubjectId || subjects[0]?.id || '';
      setSubjectId(defaultSubj);
      setSelectedChapterIds(preselectChapterId ? [preselectChapterId] : []);
      const preselectChapter = preselectChapterId
        ? chapters.find((ch) => ch.id === preselectChapterId)
        : undefined;
      setCategory('independent_study');
      setPriority(preselectChapter?.priority ?? 'medium');
      setNotes('');
    }
    setChapterPriorityFilter('all');
    setChapterStatusFilter('all');
    setChapterSearch('');
    setError(null);
  }, [
    open,
    initialSession,
    defaultDate,
    preselectSubjectId,
    preselectChapterId,
    subjects,
    chapters,
    routineActivities,
    activeTemplateId,
  ]);

  const weekday = getWeekdayIndex(date);
  const dayRoutine = useMemo(
    () => getRoutineForDay(routineActivities, activeTemplateId, weekday),
    [routineActivities, activeTemplateId, weekday]
  );
  const studyWindows = useMemo(
    () => getStudyWindowsForDay(routineActivities, activeTemplateId, weekday),
    [routineActivities, activeTemplateId, weekday]
  );

  const subjectTotalChapters = useMemo(
    () => chapters.filter((ch) => ch.subjectId === subjectId).length,
    [chapters, subjectId]
  );

  const subjectChapters = useMemo(() => {
    const q = chapterSearch.trim().toLowerCase();
    return chapters.filter((ch) => {
      if (ch.subjectId !== subjectId) return false;
      if (chapterPriorityFilter !== 'all' && ch.priority !== chapterPriorityFilter) return false;
      if (chapterStatusFilter !== 'all' && ch.status !== chapterStatusFilter) return false;
      if (q && !`${ch.chapterNumber} ${ch.title} ${ch.chapterType}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [chapters, subjectId, chapterPriorityFilter, chapterStatusFilter, chapterSearch]);

  const chapterMap = useMemo(() => {
    const m = new Map<string, Chapter>();
    for (const c of chapters) m.set(c.id, c);
    return m;
  }, [chapters]);

  const conflicts = useMemo(
    () =>
      detectSessionConflicts(
        {
          id: initialSession?.id,
          date,
          startMinutes,
          endMinutes,
          category,
        },
        dayRoutine,
        existingSessions
      ),
    [initialSession?.id, date, startMinutes, endMinutes, category, dayRoutine, existingSessions]
  );

  const toggleChapter = (cid: string) => {
    setSelectedChapterIds((prev) =>
      prev.includes(cid) ? prev.filter((id) => id !== cid) : [...prev, cid]
    );
  };

  const moveChapterOrder = (idx: number, dir: -1 | 1) => {
    setSelectedChapterIds((prev) => {
      const next = [...prev];
      const target = idx + dir;
      if (target < 0 || target >= next.length) return prev;
      [next[idx], next[target]] = [next[target], next[idx]];
      return next;
    });
  };

  const applyWindow = (win: RoutineActivity) => {
    setStartMinutes(win.startMinutes);
    setEndMinutes(win.endMinutes);
    if (win.category === 'model_test') {
      setCategory('model_test');
    } else {
      setCategory('independent_study');
    }
    setError(null);
  };

  const handleSave = async () => {
    if (!date) {
      setError('Please select a date.');
      return;
    }
    if (!subjectId) {
      setError('Please choose a subject.');
      return;
    }
    if (endMinutes <= startMinutes) {
      setError('End time must be after start time.');
      return;
    }
    const blockingRoutine = conflicts.find((c) => c.type === 'routine_blocked');
    if (blockingRoutine && category === 'independent_study') {
      setError(
        `Cannot schedule independent study over your permanent routine (${blockingRoutine.conflictingActivity?.title}). Choose an available study window instead.`
      );
      return;
    }

    setSaving(true);
    try {
      const now = new Date().toISOString();
      await onSave({
        id: initialSession?.id ?? makeId('sess'),
        date,
        startMinutes,
        endMinutes,
        expectedMinutes: Math.max(5, endMinutes - startMinutes),
        subjectId,
        chapterIds: selectedChapterIds,
        category,
        priority,
        status: initialSession?.status ?? 'planned',
        notes: notes.trim(),
        createdAt: initialSession?.createdAt ?? now,
        updatedAt: now,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const durationMinutes = Math.max(0, endMinutes - startMinutes);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initialSession ? 'Edit Study Session' : 'Schedule Study Session'}
      subtitle="Automatically respects your permanent daily routine and 12-hour clock."
      maxWidthClass="max-w-2xl"
      footer={
        <div className="flex w-full items-center justify-between gap-2">
          <div>
            {initialSession && onDelete && (
              <button
                type="button"
                onClick={async () => {
                  await onDelete(initialSession.id);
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
              onClick={handleSave}
              className="h-10 rounded-xl bg-[var(--sn-primary)] px-4 text-sm font-semibold text-white hover:bg-[var(--sn-primary-deep)] disabled:opacity-60"
            >
              {saving ? 'Saving…' : initialSession ? 'Update Session' : 'Save Session'}
            </button>
          </div>
        </div>
      }
    >
      <div className="space-y-5">
        {/* Date & Category */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="sess-date" className="block text-xs font-medium text-[var(--sn-ink-muted)]">
              Date
            </label>
            <input
              id="sess-date"
              type="date"
              value={date}
              onChange={(e) => {
                setDate(e.target.value);
                setError(null);
              }}
              className="h-10 w-full rounded-xl border border-[var(--sn-border)] bg-[var(--sn-surface)] px-3 text-sm text-[var(--sn-ink)]"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="sess-cat" className="block text-xs font-medium text-[var(--sn-ink-muted)]">
              Session type
            </label>
            <select
              id="sess-cat"
              value={category}
              onChange={(e) => {
                setCategory(e.target.value as PlannedSession['category']);
                setError(null);
              }}
              className="h-10 w-full rounded-xl border border-[var(--sn-border)] bg-[var(--sn-surface)] px-3 text-sm text-[var(--sn-ink)]"
            >
              <option value="independent_study">Independent Study</option>
              <option value="model_test">Model Test</option>
              <option value="online_class">Online Class</option>
              <option value="teacher_session">Teacher Session</option>
            </select>
          </div>
        </div>

        {/* Available Study Windows from Permanent Routine */}
        {studyWindows.length > 0 && (
          <div className="space-y-2">
            <span className="block text-xs font-medium text-[var(--sn-ink-muted)]">
              Available routine windows for this day
            </span>
            <div className="flex flex-wrap gap-2">
              {studyWindows.map((win) => {
                const isSelected =
                  startMinutes === win.startMinutes && endMinutes === win.endMinutes;
                return (
                  <button
                    key={win.id}
                    type="button"
                    onClick={() => applyWindow(win)}
                    className={`rounded-xl border px-3 py-2 text-left text-xs transition-colors ${
                      isSelected
                        ? 'border-[var(--sn-primary)] bg-[var(--sn-primary-soft)] text-[var(--sn-primary-deep)]'
                        : 'border-[var(--sn-border)] bg-[var(--sn-surface)] text-[var(--sn-ink)] hover:bg-[var(--sn-surface-subtle)]'
                    }`}
                  >
                    <span className="block font-semibold">{win.title}</span>
                    <span className="mt-0.5 block tabular-nums text-[11px] text-[var(--sn-ink-muted)]">
                      {formatTimeRange(win.startMinutes, win.endMinutes, timeFormat)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Strict 12-hour Start / End Time Pickers */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <TimePicker12h
            id="sess-start"
            label="Start time"
            valueMinutes={startMinutes}
            onChange={(m) => {
              setStartMinutes(m);
              setError(null);
            }}
          />
          <TimePicker12h
            id="sess-end"
            label="End time"
            valueMinutes={endMinutes}
            onChange={(m) => {
              setEndMinutes(m);
              setError(null);
            }}
            allowEndOfDay
          />
        </div>

        {durationMinutes > 0 && (
          <p className="text-xs text-[var(--sn-ink-muted)] tabular-nums">
            Planned duration: <strong className="text-[var(--sn-ink)]">{formatDurationMinutes(durationMinutes)}</strong> ·{' '}
            {formatTimeRange(startMinutes, endMinutes, timeFormat)}
          </p>
        )}

        {/* Conflict Warnings */}
        {conflicts.length > 0 && (
          <div className="space-y-1.5 rounded-xl border border-[#E6B86A] bg-[#FDF5E6] px-3.5 py-2.5 text-xs text-[#8C6119] dark:bg-[#362B1A] dark:text-[#E6B86A] dark:border-[#5C4624]">
            {conflicts.map((c, i) => (
              <div key={i} className="flex items-start gap-2">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>{c.message}</span>
              </div>
            ))}
          </div>
        )}

        {/* Subject & Priority */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="space-y-1.5 sm:col-span-2">
            <label htmlFor="sess-subject" className="block text-xs font-medium text-[var(--sn-ink-muted)]">
              Subject
            </label>
            <select
              id="sess-subject"
              value={subjectId}
              onChange={(e) => {
                setSubjectId(e.target.value);
                setSelectedChapterIds([]);
              }}
              className="h-10 w-full rounded-xl border border-[var(--sn-border)] bg-[var(--sn-surface)] px-3 text-sm text-[var(--sn-ink)]"
            >
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <label htmlFor="sess-priority" className="block text-xs font-medium text-[var(--sn-ink-muted)]">
              Priority
            </label>
            <select
              id="sess-priority"
              value={priority}
              onChange={(e) => setPriority(e.target.value as Priority)}
              className="h-10 w-full rounded-xl border border-[var(--sn-border)] bg-[var(--sn-surface)] px-3 text-sm text-[var(--sn-ink)]"
            >
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </div>
        </div>

        {/* Chapter Multi-Selection & Ordering */}
        <div className="space-y-3 border-t border-[var(--sn-border)] pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[var(--sn-ink)]">
              Assign chapters ({selectedChapterIds.length} selected)
            </span>
            <div className="flex items-center gap-2">
              <select
                aria-label="Filter chapters by priority"
                value={chapterPriorityFilter}
                onChange={(e) => setChapterPriorityFilter(e.target.value as Priority | 'all')}
                className="h-8 rounded-lg border border-[var(--sn-border)] bg-[var(--sn-surface)] px-2 text-xs text-[var(--sn-ink)]"
              >
                <option value="all">All priorities</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
              <select
                aria-label="Filter chapters by status"
                value={chapterStatusFilter}
                onChange={(e) => setChapterStatusFilter(e.target.value as ChapterStatus | 'all')}
                className="h-8 rounded-lg border border-[var(--sn-border)] bg-[var(--sn-surface)] px-2 text-xs text-[var(--sn-ink)]"
              >
                <option value="all">All statuses</option>
                <option value="not_started">Not Started</option>
                <option value="in_progress">In Progress</option>
                <option value="completed">Completed</option>
              </select>
            </div>
          </div>

          {subjectTotalChapters > 10 && (
            <input
              type="search"
              value={chapterSearch}
              onChange={(e) => setChapterSearch(e.target.value)}
              placeholder="Search chapters by name, number, or section..."
              aria-label="Search chapters in subject"
              className="font-bn h-9 w-full rounded-xl border border-[var(--sn-border)] bg-[var(--sn-surface)] px-3 text-xs text-[var(--sn-ink)] placeholder:text-[var(--sn-ink-muted)]"
            />
          )}

          {selectedChapterIds.length > 0 && (
            <div className="space-y-1.5 rounded-xl bg-[var(--sn-surface-subtle)] p-2.5">
              <p className="text-[11px] font-medium text-[var(--sn-ink-muted)] px-1">
                Study order
              </p>
              {selectedChapterIds.map((cid, idx) => {
                const ch = chapterMap.get(cid);
                if (!ch) return null;
                return (
                  <div
                    key={cid}
                    className="flex items-center justify-between gap-2 rounded-lg bg-[var(--sn-surface)] px-3 py-1.5 text-xs"
                  >
                    <span className="truncate font-medium text-[var(--sn-ink)]">
                      {idx + 1}. {ch.chapterNumber ? `Ch. ${ch.chapterNumber}: ` : ''}
                      {ch.title}
                    </span>
                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveChapterOrder(idx, -1)}
                        aria-label={`Move ${ch.title} up`}
                        className="rounded p-1 text-[var(--sn-ink-muted)] hover:bg-[var(--sn-surface-subtle)] disabled:opacity-30"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === selectedChapterIds.length - 1}
                        onClick={() => moveChapterOrder(idx, 1)}
                        aria-label={`Move ${ch.title} down`}
                        className="rounded p-1 text-[var(--sn-ink-muted)] hover:bg-[var(--sn-surface-subtle)] disabled:opacity-30"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {subjectChapters.length === 0 ? (
            <p className="rounded-xl border border-dashed border-[var(--sn-border)] px-4 py-4 text-center text-xs text-[var(--sn-ink-muted)]">
              No chapters found for this subject yet. You can still schedule the subject session now or add verified chapters in the Subjects section.
            </p>
          ) : (
            <div className="max-h-48 space-y-1.5 overflow-y-auto pr-1">
              {subjectChapters.map((ch) => {
                const checked = selectedChapterIds.includes(ch.id);
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => toggleChapter(ch.id)}
                    className={`flex w-full items-center justify-between gap-3 rounded-xl border px-3 py-2.5 text-left transition-colors ${
                      checked
                        ? 'border-[var(--sn-primary)] bg-[var(--sn-primary-soft)]'
                        : 'border-[var(--sn-border)] bg-[var(--sn-surface)] hover:bg-[var(--sn-surface-subtle)]'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="font-bn truncate text-xs font-semibold text-[var(--sn-ink)]">
                        {ch.chapterNumber ? `Ch. ${ch.chapterNumber} · ` : ''}
                        {ch.title}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[var(--sn-ink-muted)] tabular-nums">
                        {ch.chapterType} · {PRIORITY_META[ch.priority].label} · {CHAPTER_STATUS_META[ch.status].label} · {formatDurationMinutes(ch.estimatedMinutes)}
                      </p>
                    </div>
                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                        checked
                          ? 'border-[var(--sn-primary)] bg-[var(--sn-primary)] text-white'
                          : 'border-[var(--sn-border)]'
                      }`}
                    >
                      {checked && <Check className="h-3.5 w-3.5" />}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Notes */}
        <div className="space-y-1.5">
          <label htmlFor="sess-notes" className="block text-xs font-medium text-[var(--sn-ink-muted)]">
            Notes (optional)
          </label>
          <textarea
            id="sess-notes"
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Specific problems, formulas, or reading goal for this session"
            className="w-full rounded-xl border border-[var(--sn-border)] bg-[var(--sn-surface)] px-3.5 py-2.5 text-sm text-[var(--sn-ink)] placeholder:text-[var(--sn-ink-muted)]"
          />
        </div>

        {error && (
          <p className="rounded-xl bg-[#FDEEEF] px-3.5 py-2.5 text-xs font-medium text-[#B84A4A] dark:bg-[#3A2022] dark:text-[#EB8A8A]">
            {error}
          </p>
        )}
      </div>
    </Modal>
  );
}
