import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  CheckSquare,
  Pause,
  Play,
  RotateCcw,
  SkipForward,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import { useTimer } from '../contexts/TimerContext';
import { deleteFocusRecord } from '../database/repository';
import { useToast } from '../contexts/ToastContext';
import { CATEGORY_META } from '../utils/constants';
import {
  formatClockSeconds,
  formatIsoTo12hTime,
  formatSecondsCompact,
  formatShortDate,
  formatTimeRange,
  toLocalDateKey,
} from '../utils/timeUtils';
import type {
  Chapter,
  FocusSessionRecord,
  PlannedSession,
  Subject,
  TimerMode,
  UserSettings,
} from '../types/models';

interface FocusPageProps {
  settings: UserSettings;
  subjects: Subject[];
  chapters: Chapter[];
  plannedSessions: PlannedSession[];
  focusRecords: FocusSessionRecord[];
}

export function FocusPage({
  settings,
  subjects,
  chapters,
  plannedSessions,
  focusRecords,
}: FocusPageProps) {
  const { showToast } = useToast();
  const {
    timer,
    displaySeconds,
    focusedSecondsNow,
    progressFraction,
    setMode,
    setAssociation,
    setDurations,
    start,
    pause,
    resume,
    reset,
    skipBreak,
    finishAndSave,
  } = useTimer();

  const [configOpen, setConfigOpen] = useState(false);

  const todayKey = toLocalDateKey(new Date());
  const todayPlanned = useMemo(
    () =>
      plannedSessions
        .filter((s) => s.date === todayKey && s.status === 'planned')
        .sort((a, b) => a.startMinutes - b.startMinutes),
    [plannedSessions, todayKey]
  );

  const selectedSubject = subjects.find((s) => s.id === timer.subjectId);
  const subjectChapters = useMemo(
    () => (timer.subjectId ? chapters.filter((c) => c.subjectId === timer.subjectId) : []),
    [chapters, timer.subjectId]
  );
  const selectedChapter = chapters.find((c) => c.id === timer.chapterId);

  const recentRecords = useMemo(
    () =>
      [...focusRecords]
        .sort((a, b) => b.endedAt.localeCompare(a.endedAt))
        .slice(0, 10),
    [focusRecords]
  );

  const radius = 118;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - progressFraction);

  const phaseLabel =
    timer.mode === 'pomodoro'
      ? timer.phase === 'focus'
        ? `Focus · Cycle ${timer.pomodoroCycle}`
        : timer.phase === 'short_break'
          ? 'Short Break'
          : 'Long Break'
      : timer.mode === 'stopwatch'
        ? 'Open Stopwatch'
        : 'Countdown Timer';

  const ringColor =
    timer.phase === 'focus' ? 'var(--sn-primary)' : '#75B995';

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="space-y-6"
    >
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--sn-ink)]">
            Focus Timer
          </h1>
          <p className="mt-1 text-sm text-[var(--sn-ink-muted)]">
            Only active focus time is recorded. Pauses and breaks are excluded automatically.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setConfigOpen((v) => !v)}
          className="flex h-10 items-center gap-1.5 rounded-xl border border-[var(--sn-border)] bg-[var(--sn-surface)] px-3.5 text-xs font-semibold text-[var(--sn-ink)] hover:bg-[var(--sn-surface-subtle)] self-start sm:self-auto"
        >
          <SlidersHorizontal className="h-3.5 w-3.5 text-[var(--sn-primary)]" />
          <span>Customize durations</span>
        </button>
      </div>

      {/* Timer Main Card */}
      <section className="card-surface rounded-[24px] p-6 sm:p-8 flex flex-col items-center">
        {/* Mode Tabs */}
        <div
          role="tablist"
          aria-label="Timer mode"
          className="inline-flex items-center gap-1 rounded-xl bg-[var(--sn-surface-subtle)] p-1 border border-[var(--sn-border)]"
        >
          {(
            [
              { id: 'pomodoro', label: 'Pomodoro' },
              { id: 'stopwatch', label: 'Stopwatch' },
              { id: 'countdown', label: 'Countdown' },
            ] as Array<{ id: TimerMode; label: string }>
          ).map((m) => {
            const active = timer.mode === m.id;
            return (
              <button
                key={m.id}
                role="tab"
                type="button"
                aria-selected={active}
                disabled={timer.isRunning && !active}
                onClick={() => setMode(m.id)}
                className={`h-9 rounded-lg px-4 text-xs font-semibold transition-colors whitespace-nowrap disabled:opacity-45 ${
                  active
                    ? 'bg-[var(--sn-surface)] text-[var(--sn-primary-deep)] shadow-sm'
                    : 'text-[var(--sn-ink-muted)] hover:text-[var(--sn-ink)]'
                }`}
              >
                {m.label}
              </button>
            );
          })}
        </div>

        {/* Custom Duration Drawer */}
        {configOpen && (
          <div className="mt-5 grid w-full max-w-lg grid-cols-2 gap-3 rounded-2xl bg-[var(--sn-surface-subtle)] p-4 sm:grid-cols-4">
            <DurationInput
              label="Focus (min)"
              value={timer.focusMinutes}
              disabled={timer.isRunning}
              onChange={(v) => setDurations({ focusMinutes: v })}
            />
            <DurationInput
              label="Short break"
              value={timer.shortBreakMinutes}
              disabled={timer.isRunning}
              onChange={(v) => setDurations({ shortBreakMinutes: v })}
            />
            <DurationInput
              label="Long break"
              value={timer.longBreakMinutes}
              disabled={timer.isRunning}
              onChange={(v) => setDurations({ longBreakMinutes: v })}
            />
            <DurationInput
              label="Countdown"
              value={timer.countdownMinutes}
              disabled={timer.isRunning}
              onChange={(v) => setDurations({ countdownMinutes: v })}
            />
          </div>
        )}

        {/* Circular Progress Ring */}
        <div className="relative mt-8 flex h-[270px] w-[270px] items-center justify-center sm:h-[290px] sm:w-[290px]">
          <svg
            viewBox="0 0 280 280"
            className="h-full w-full -rotate-90"
            aria-hidden="true"
          >
            <circle
              cx="140"
              cy="140"
              r={radius}
              fill="none"
              stroke="var(--sn-primary-soft)"
              strokeWidth="12"
            />
            <circle
              cx="140"
              cy="140"
              r={radius}
              fill="none"
              stroke={ringColor}
              strokeWidth="12"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              className="transition-[stroke-dashoffset,stroke] duration-500 ease-out"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
            <span className="text-xs font-semibold text-[var(--sn-ink-muted)]">
              {phaseLabel}
            </span>
            <span
              data-testid="timer-display"
              className="mt-1 text-5xl sm:text-[54px] font-extrabold tracking-tight tabular-nums text-[var(--sn-ink)] leading-none"
            >
              {formatClockSeconds(displaySeconds)}
            </span>
            <span className="mt-2.5 text-xs font-medium text-[var(--sn-ink-muted)] truncate max-w-[190px]">
              {selectedSubject ? selectedSubject.name : 'Unplanned study session'}
            </span>
            {selectedChapter && (
              <span className="mt-0.5 text-[11px] text-[var(--sn-ink-muted)] truncate max-w-[190px]">
                {selectedChapter.title}
              </span>
            )}
            {focusedSecondsNow > 0 && (
              <span className="mt-2 text-[11px] font-semibold tabular-nums text-[var(--sn-primary-deep)]">
                Recorded: {formatSecondsCompact(focusedSecondsNow)}
              </span>
            )}
          </div>
        </div>

        {/* Controls */}
        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          {!timer.isRunning ? (
            <button
              type="button"
              onClick={start}
              className="flex h-12 min-w-[140px] items-center justify-center gap-2 rounded-2xl bg-[var(--sn-primary)] px-6 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[var(--sn-primary-deep)]"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>Start</span>
            </button>
          ) : timer.isPaused ? (
            <button
              type="button"
              onClick={resume}
              className="flex h-12 min-w-[140px] items-center justify-center gap-2 rounded-2xl bg-[var(--sn-primary)] px-6 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[var(--sn-primary-deep)]"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>Resume</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={pause}
              className="flex h-12 min-w-[140px] items-center justify-center gap-2 rounded-2xl bg-[var(--sn-primary)] px-6 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[var(--sn-primary-deep)]"
            >
              <Pause className="h-4 w-4 fill-current" />
              <span>Pause</span>
            </button>
          )}

          {timer.mode === 'pomodoro' && timer.phase !== 'focus' && (
            <button
              type="button"
              onClick={skipBreak}
              className="flex h-12 items-center gap-1.5 rounded-2xl border border-[var(--sn-border)] bg-[var(--sn-surface)] px-4 text-sm font-semibold text-[var(--sn-ink)] hover:bg-[var(--sn-surface-subtle)]"
            >
              <SkipForward className="h-4 w-4" />
              <span>Skip Break</span>
            </button>
          )}

          <button
            type="button"
            onClick={reset}
            className="flex h-12 items-center gap-1.5 rounded-2xl border border-[var(--sn-border)] bg-[var(--sn-surface)] px-4 text-sm font-semibold text-[var(--sn-ink-muted)] hover:bg-[var(--sn-surface-subtle)] hover:text-[var(--sn-ink)]"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Reset</span>
          </button>

          <button
            type="button"
            disabled={!timer.isRunning && focusedSecondsNow === 0}
            onClick={finishAndSave}
            className="flex h-12 items-center gap-1.5 rounded-2xl border border-[#75B995] bg-[#EDF7F2] px-4 text-sm font-semibold text-[#3F7E5F] hover:opacity-90 disabled:opacity-40 dark:bg-[#1B3328] dark:text-[#75B995]"
          >
            <CheckSquare className="h-4 w-4" />
            <span>Finish & Save</span>
          </button>
        </div>

        {/* Session Association */}
        <div className="mt-8 grid w-full max-w-3xl grid-cols-1 gap-3 border-t border-[var(--sn-border)] pt-6 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-1">
            <label htmlFor="focus-subj" className="block text-[11px] font-medium text-[var(--sn-ink-muted)]">
              Subject
            </label>
            <select
              id="focus-subj"
              value={timer.subjectId ?? ''}
              onChange={(e) =>
                setAssociation({
                  subjectId: e.target.value || null,
                  chapterId: null,
                })
              }
              className="h-10 w-full rounded-xl border border-[var(--sn-border)] bg-[var(--sn-surface)] px-2.5 text-xs font-medium text-[var(--sn-ink)]"
            >
              <option value="">Unplanned / None</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label htmlFor="focus-ch" className="block text-[11px] font-medium text-[var(--sn-ink-muted)]">
              Chapter
            </label>
            <select
              id="focus-ch"
              value={timer.chapterId ?? ''}
              disabled={!timer.subjectId}
              onChange={(e) => setAssociation({ chapterId: e.target.value || null })}
              className="h-10 w-full rounded-xl border border-[var(--sn-border)] bg-[var(--sn-surface)] px-2.5 text-xs font-medium text-[var(--sn-ink)] disabled:opacity-50"
            >
              <option value="">General study</option>
              {subjectChapters.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.chapterNumber ? `Ch. ${c.chapterNumber}: ` : ''}
                  {c.title}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label htmlFor="focus-cat" className="block text-[11px] font-medium text-[var(--sn-ink-muted)]">
              Category
            </label>
            <select
              id="focus-cat"
              value={timer.category}
              onChange={(e) =>
                setAssociation({
                  category: e.target.value as typeof timer.category,
                })
              }
              className="h-10 w-full rounded-xl border border-[var(--sn-border)] bg-[var(--sn-surface)] px-2.5 text-xs font-medium text-[var(--sn-ink)]"
            >
              <option value="independent_study">Independent Study</option>
              <option value="model_test">Model Test</option>
              <option value="online_class">Online Class</option>
              <option value="teacher_session">Teacher Session</option>
            </select>
          </div>

          <div className="space-y-1">
            <label htmlFor="focus-planned" className="block text-[11px] font-medium text-[var(--sn-ink-muted)]">
              Link planned session
            </label>
            <select
              id="focus-planned"
              value={timer.plannedSessionId ?? ''}
              onChange={(e) => {
                const pid = e.target.value || null;
                const found = todayPlanned.find((s) => s.id === pid);
                if (found) {
                  setAssociation({
                    plannedSessionId: found.id,
                    subjectId: found.subjectId,
                    chapterId: found.chapterIds[0] ?? null,
                    category: found.category,
                  });
                } else {
                  setAssociation({ plannedSessionId: null });
                }
              }}
              className="h-10 w-full rounded-xl border border-[var(--sn-border)] bg-[var(--sn-surface)] px-2.5 text-xs font-medium text-[var(--sn-ink)]"
            >
              <option value="">None (unlinked)</option>
              {todayPlanned.map((s) => {
                const subj = subjects.find((x) => x.id === s.subjectId);
                const firstCh = s.chapterIds.length > 0
                  ? chapters.find((c) => c.id === s.chapterIds[0])
                  : undefined;
                const range = formatTimeRange(s.startMinutes, s.endMinutes, settings.timeFormat);
                return (
                  <option key={s.id} value={s.id}>
                    {subj?.name ?? 'Session'} · {range}
                    {firstCh ? ` · ${firstCh.title}` : ''}
                  </option>
                );
              })}
            </select>
          </div>
        </div>
      </section>

      {/* Recent Study History */}
      <section className="card-surface rounded-[22px] p-5 sm:p-6">
        <h2 className="text-base font-bold text-[var(--sn-ink)]">Recent Focus History</h2>
        {recentRecords.length === 0 ? (
          <p className="mt-3 text-xs text-[var(--sn-ink-muted)]">
            No focus sessions recorded yet. Start the timer above and press Finish &amp; Save when you wrap up.
          </p>
        ) : (
          <div className="mt-3 divide-y divide-[var(--sn-border)]">
            {recentRecords.map((r) => {
              const subj = subjects.find((s) => s.id === r.subjectId);
              const ch = chapters.find((c) => c.id === r.chapterId);
              return (
                <div
                  key={r.id}
                  className="flex items-center justify-between gap-3 py-3 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-[var(--sn-ink)] truncate">
                      {subj?.name ?? 'Unplanned Study'}
                      {ch ? ` · ${ch.title}` : ''}
                    </p>
                    <p className="mt-0.5 text-[var(--sn-ink-muted)] tabular-nums">
                      {formatShortDate(r.date)} · {formatIsoTo12hTime(r.startedAt, settings.timeFormat)} –{' '}
                      {formatIsoTo12hTime(r.endedAt, settings.timeFormat)} ·{' '}
                      {CATEGORY_META[r.category].label} ·{' '}
                      {r.timerMode.charAt(0).toUpperCase() + r.timerMode.slice(1)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-bold tabular-nums text-[var(--sn-primary-deep)]">
                      {formatSecondsCompact(r.focusedSeconds)}
                    </span>
                    <button
                      type="button"
                      aria-label="Delete focus record"
                      onClick={async () => {
                        await deleteFocusRecord(r.id);
                        showToast('info', 'Focus record deleted');
                      }}
                      className="rounded-lg p-1.5 text-[var(--sn-ink-muted)] hover:bg-[#FDEEEF] hover:text-[#C75C5C]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </motion.div>
  );
}

function DurationInput({
  label,
  value,
  disabled,
  onChange,
}: {
  label: string;
  value: number;
  disabled: boolean;
  onChange: (val: number) => void;
}) {
  return (
    <div className="space-y-1">
      <label className="block text-[11px] font-medium text-[var(--sn-ink-muted)]">{label}</label>
      <input
        type="number"
        min={1}
        max={240}
        disabled={disabled}
        value={value}
        onChange={(e) => {
          const n = Math.max(1, Math.min(240, Math.round(Number(e.target.value) || 1)));
          onChange(n);
        }}
        className="h-9 w-full rounded-xl border border-[var(--sn-border)] bg-[var(--sn-surface)] px-2.5 text-xs font-semibold tabular-nums text-[var(--sn-ink)] disabled:opacity-50"
      />
    </div>
  );
}
