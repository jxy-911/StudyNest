import { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  CalendarPlus,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  Layers,
  Plus,
} from 'lucide-react';
import {
  deletePlannedSession,
  savePlannedSession,
} from '../database/repository';
import { useToast } from '../contexts/ToastContext';
import { SubjectIcon } from '../components/common/SubjectIcon';
import { TodayTimelineStrip } from '../features/weekly-planner/TodayTimelineStrip';
import { SessionModal } from '../features/weekly-planner/SessionModal';
import { SessionDetailModal } from '../features/weekly-planner/SessionDetailModal';
import { WeeklyTemplatesModal } from '../features/weekly-planner/WeeklyTemplatesModal';
import { CATEGORY_META, DAY_NAMES, PRIORITY_META } from '../utils/constants';
import {
  calculateDayAllocation,
  formatWeekRange,
  getRoutineForDay,
  getUnscheduledChapters,
  getWeekdayIndex,
  getWeekDates,
} from '../utils/scheduleUtils';
import {
  addDaysToDateKey,
  formatDurationMinutes,
  formatShortDate,
  formatTimeRange,
  toLocalDateKey,
} from '../utils/timeUtils';
import type {
  Chapter,
  FocusSessionRecord,
  PlannedSession,
  RoutineActivity,
  Subject,
  UserSettings,
  WeeklyTemplate,
} from '../types/models';

interface WeekPageProps {
  settings: UserSettings;
  subjects: Subject[];
  chapters: Chapter[];
  routineActivities: RoutineActivity[];
  plannedSessions: PlannedSession[];
  weeklyTemplates: WeeklyTemplate[];
  focusRecords: FocusSessionRecord[];
}

export function WeekPage({
  settings,
  subjects,
  chapters,
  routineActivities,
  plannedSessions,
  weeklyTemplates,
  focusRecords,
}: WeekPageProps) {
  const { showToast } = useToast();
  const todayKey = toLocalDateKey(new Date());
  const [selectedDate, setSelectedDate] = useState(todayKey);
  const [sessionModalOpen, setSessionModalOpen] = useState(false);
  const [editingSession, setEditingSession] = useState<PlannedSession | null>(null);
  const [detailSession, setDetailSession] = useState<PlannedSession | null>(null);
  const [templatesModalOpen, setTemplatesModalOpen] = useState(false);
  const [preselect, setPreselect] = useState<{ subjectId?: string; chapterId?: string }>({});

  const weekDates = useMemo(
    () => getWeekDates(selectedDate, settings.weekStartsOn),
    [selectedDate, settings.weekStartsOn]
  );

  const activeTemplateId = settings.activeRoutineTemplateId || 'regular_school_day';
  const todayRoutine = useMemo(
    () => getRoutineForDay(routineActivities, activeTemplateId, getWeekdayIndex(todayKey)),
    [routineActivities, activeTemplateId, todayKey]
  );

  const subjectMap = useMemo(() => {
    const m = new Map<string, Subject>();
    for (const s of subjects) m.set(s.id, s);
    return m;
  }, [subjects]);

  const chapterMap = useMemo(() => {
    const m = new Map<string, Chapter>();
    for (const c of chapters) m.set(c.id, c);
    return m;
  }, [chapters]);

  const selectedDayWeekday = getWeekdayIndex(selectedDate);
  const selectedDayAllocation = useMemo(
    () => calculateDayAllocation(routineActivities, activeTemplateId, selectedDayWeekday),
    [routineActivities, activeTemplateId, selectedDayWeekday]
  );

  const selectedDaySessions = useMemo(
    () =>
      plannedSessions
        .filter((s) => s.date === selectedDate)
        .sort((a, b) => a.startMinutes - b.startMinutes),
    [plannedSessions, selectedDate]
  );

  const weekSessionCount = useMemo(() => {
    const set = new Set(weekDates);
    return plannedSessions.filter((s) => set.has(s.date)).length;
  }, [plannedSessions, weekDates]);

  // Today real stats
  const todaySessions = useMemo(
    () => plannedSessions.filter((s) => s.date === todayKey),
    [plannedSessions, todayKey]
  );
  const todayPlannedMins = todaySessions.reduce((s, p) => s + p.expectedMinutes, 0);
  const todayActualFocusedMins = Math.round(
    focusRecords
      .filter(
        (r) =>
          r.date === todayKey &&
          (r.category === 'independent_study' || r.category === 'model_test')
      )
      .reduce((s, r) => s + r.focusedSeconds, 0) / 60
  );

  const selectedDayActualFocusedMins = Math.round(
    focusRecords
      .filter((r) => r.date === selectedDate)
      .reduce((s, r) => s + r.focusedSeconds, 0) / 60
  );

  const unscheduledChapters = useMemo(
    () => getUnscheduledChapters(chapters, plannedSessions, todayKey),
    [chapters, plannedSessions, todayKey]
  );

  const shiftWeek = (deltaWeeks: number) => {
    setSelectedDate((prev) => addDaysToDateKey(prev, deltaWeeks * 7));
  };

  const handleToggleComplete = async (session: PlannedSession) => {
    const nextStatus = session.status === 'completed' ? 'planned' : 'completed';
    await savePlannedSession({ ...session, status: nextStatus });
    showToast(
      nextStatus === 'completed' ? 'success' : 'info',
      nextStatus === 'completed' ? 'Session completed' : 'Marked as planned'
    );
  };

  const handleMoveToDate = async (session: PlannedSession, targetDate: string) => {
    await savePlannedSession({ ...session, date: targetDate });
    showToast('success', 'Session moved', `Rescheduled to ${formatShortDate(targetDate)}.`);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="space-y-6"
    >
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--sn-ink)]">
            Weekly Planner
          </h1>
          <p className="mt-1 text-sm text-[var(--sn-ink-muted)] tabular-nums">
            {formatWeekRange(weekDates)} · Your time. Your studies. Your progress.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setTemplatesModalOpen(true)}
            className="flex h-10 items-center gap-1.5 rounded-xl border border-[var(--sn-border)] bg-[var(--sn-surface)] px-3.5 text-xs font-semibold text-[var(--sn-ink)] hover:bg-[var(--sn-surface-subtle)] whitespace-nowrap"
          >
            <Layers className="h-3.5 w-3.5 text-[var(--sn-primary)]" />
            <span>Templates</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingSession(null);
              setPreselect({});
              setSessionModalOpen(true);
            }}
            className="flex h-10 items-center gap-1.5 rounded-xl bg-[var(--sn-primary)] px-4 text-sm font-semibold text-white hover:bg-[var(--sn-primary-deep)] whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            <span>Add Session</span>
          </button>
        </div>
      </div>

      {/* Today Live Dashboard Strip */}
      <TodayTimelineStrip
        displayName={settings.displayName}
        todayKey={todayKey}
        todayRoutine={todayRoutine}
        plannedMinutes={todayPlannedMins}
        actualFocusedMinutes={todayActualFocusedMins}
        completedSessions={todaySessions.filter((s) => s.status === 'completed').length}
        remainingSessions={todaySessions.filter((s) => s.status === 'planned').length}
        timeFormat={settings.timeFormat}
      />

      {/* Week Navigation & 7-Day Selector */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => shiftWeek(-1)}
              aria-label="Previous week"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--sn-border)] bg-[var(--sn-surface)] text-[var(--sn-ink)] hover:bg-[var(--sn-surface-subtle)]"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setSelectedDate(todayKey)}
              className="h-9 rounded-xl border border-[var(--sn-border)] bg-[var(--sn-surface)] px-3 text-xs font-semibold text-[var(--sn-ink)] hover:bg-[var(--sn-surface-subtle)]"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => shiftWeek(1)}
              aria-label="Next week"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--sn-border)] bg-[var(--sn-surface)] text-[var(--sn-ink)] hover:bg-[var(--sn-surface-subtle)]"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
          <span className="text-xs font-medium text-[var(--sn-ink-muted)] tabular-nums">
            {weekSessionCount} planned this week
          </span>
        </div>

        <div className="grid grid-cols-7 gap-1.5 sm:gap-2.5 overflow-x-auto no-scrollbar">
          {weekDates.map((d) => {
            const wd = getWeekdayIndex(d);
            const active = d === selectedDate;
            const isToday = d === todayKey;
            const daySessions = plannedSessions.filter((s) => s.date === d);
            const doneCount = daySessions.filter((s) => s.status === 'completed').length;
            const pct = daySessions.length > 0 ? Math.round((doneCount / daySessions.length) * 100) : 0;
            const dayNum = Number(d.slice(8, 10));

            return (
              <button
                key={d}
                type="button"
                onClick={() => setSelectedDate(d)}
                className={`relative flex flex-col items-center justify-start rounded-2xl px-1.5 pt-2.5 pb-2 sm:pt-3 sm:pb-2.5 min-h-[78px] sm:min-h-[86px] transition-all min-w-[44px] ${
                  active
                    ? 'bg-[var(--sn-primary)] text-white shadow-sm'
                    : 'card-surface text-[var(--sn-ink)] hover:bg-[var(--sn-surface-subtle)]'
                }`}
              >
                <span
                  className={`text-[10px] sm:text-xs font-medium ${
                    active ? 'text-white/85' : 'text-[var(--sn-ink-muted)]'
                  }`}
                >
                  {DAY_NAMES[wd].short}
                </span>
                <span className="mt-0.5 text-sm sm:text-base font-bold tabular-nums leading-tight">
                  {dayNum}
                </span>
                <div className="mt-1.5 h-1 w-7 overflow-hidden rounded-full bg-black/10 dark:bg-white/15">
                  <div
                    className={`h-full rounded-full transition-all ${
                      active ? 'bg-white' : 'bg-[var(--sn-primary)]'
                    }`}
                    style={{ width: daySessions.length > 0 ? `${Math.max(20, pct)}%` : '0%' }}
                  />
                </div>
                <span
                  className={`mt-1 h-2.5 text-[9px] font-semibold leading-none ${
                    isToday
                      ? active
                        ? 'text-white/90'
                        : 'text-[var(--sn-primary-deep)]'
                      : 'invisible'
                  }`}
                  aria-hidden={!isToday}
                >
                  Today
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Split: Daily Study Plan + Unscheduled Chapters */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3 items-start">
        {/* Selected Day Sessions (2 columns on desktop) */}
        <section className="card-surface rounded-[22px] p-5 sm:p-6 lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[var(--sn-border)]">
            <div>
              <h2 className="text-lg font-bold text-[var(--sn-ink)]">
                {DAY_NAMES[selectedDayWeekday].full}, {formatShortDate(selectedDate)}
              </h2>
              <p className="mt-0.5 text-xs text-[var(--sn-ink-muted)] tabular-nums">
                {selectedDayAllocation.isTeacherDay ? 'Teacher Day' : 'Regular Study Day'} ·{' '}
                {formatDurationMinutes(selectedDayAllocation.independentPlusModelMinutes)} self-study window
                {selectedDayAllocation.teacherSessionMinutes > 0
                  ? ` · ${formatDurationMinutes(selectedDayAllocation.teacherSessionMinutes)} teacher · ${formatDurationMinutes(selectedDayAllocation.onlineClassMinutes)} online class`
                  : ''}
                {selectedDayActualFocusedMins > 0
                  ? ` · ${formatDurationMinutes(selectedDayActualFocusedMins)} focused`
                  : ''}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setEditingSession(null);
                setPreselect({});
                setSessionModalOpen(true);
              }}
              className="flex h-9 items-center gap-1.5 rounded-xl bg-[var(--sn-primary-soft)] px-3 text-xs font-semibold text-[var(--sn-primary-deep)] hover:opacity-90 whitespace-nowrap"
            >
              <CalendarPlus className="h-3.5 w-3.5" />
              <span>Schedule session</span>
            </button>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={selectedDate}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16 }}
              className="mt-4"
            >
              {selectedDaySessions.length === 0 ? (
                <div className="py-12 text-center">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--sn-primary-soft)] text-[var(--sn-primary)]">
                    <CalendarPlus className="h-6 w-6" />
                  </div>
                  <p className="mt-3 text-sm font-semibold text-[var(--sn-ink)]">
                    No study sessions planned yet
                  </p>
                  <p className="mt-1 mx-auto max-w-sm text-xs text-[var(--sn-ink-muted)] leading-relaxed">
                    Assign subjects and chapters to your {DAY_NAMES[selectedDayWeekday].full} study windows to turn your routine into a focused plan.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingSession(null);
                      setPreselect({});
                      setSessionModalOpen(true);
                    }}
                    className="mt-4 h-10 rounded-xl bg-[var(--sn-primary)] px-4 text-sm font-semibold text-white hover:bg-[var(--sn-primary-deep)]"
                  >
                    Plan first session
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {selectedDaySessions.map((session) => {
                    const subject = subjectMap.get(session.subjectId);
                    const chNames = session.chapterIds
                      .map((id) => chapterMap.get(id))
                      .filter((c): c is Chapter => Boolean(c))
                      .map((c) => `${c.chapterNumber ? `Ch. ${c.chapterNumber}: ` : ''}${c.title}`);
                    const done = session.status === 'completed';

                    return (
                      <div
                        key={session.id}
                        className={`flex items-start gap-3 rounded-2xl border p-4 transition-colors ${
                          done
                            ? 'border-[#CFE8DA] bg-[#F5FBF8] dark:border-[#244537] dark:bg-[#142620]'
                            : 'border-[var(--sn-border)] bg-[var(--sn-surface)] hover:bg-[var(--sn-surface-subtle)]'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => handleToggleComplete(session)}
                          aria-label={
                            done
                              ? `Mark ${subject?.name ?? 'session'} as planned`
                              : `Mark ${subject?.name ?? 'session'} as completed`
                          }
                          className="mt-1 shrink-0 text-[var(--sn-ink-muted)] hover:text-[var(--sn-primary)]"
                        >
                          {done ? (
                            <CheckCircle2 className="h-5 w-5 text-[#4F9A75] dark:text-[#75B995]" />
                          ) : (
                            <Circle className="h-5 w-5" />
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => setDetailSession(session)}
                          className="flex flex-1 items-start gap-3 text-left min-w-0"
                        >
                          <div
                            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                            style={{
                              backgroundColor: subject?.accentSoftHex ?? '#E6F0FF',
                              color: subject?.accentHex ?? '#4387E8',
                            }}
                          >
                            <SubjectIcon name={subject?.icon ?? 'BookOpen'} className="h-5 w-5" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <h3
                                className={`text-sm font-semibold ${
                                  done
                                    ? 'line-through text-[var(--sn-ink-muted)]'
                                    : 'text-[var(--sn-ink)]'
                                }`}
                              >
                                {subject?.name ?? 'Unknown Subject'}
                              </h3>
                              <span className="text-xs font-semibold tabular-nums text-[var(--sn-ink-muted)]">
                                {formatTimeRange(
                                  session.startMinutes,
                                  session.endMinutes,
                                  settings.timeFormat
                                )}
                              </span>
                            </div>
                            {chNames.length > 0 ? (
                              <p className="font-bn mt-1 text-xs font-medium text-[var(--sn-ink)] leading-snug">
                                {chNames.join(' · ')}
                              </p>
                            ) : (
                              <p className="mt-1 text-xs text-[var(--sn-ink-muted)]">
                                General subject study
                              </p>
                            )}
                            <p className="mt-1.5 text-[11px] text-[var(--sn-ink-muted)] tabular-nums">
                              {formatDurationMinutes(session.expectedMinutes)} ·{' '}
                              {CATEGORY_META[session.category].label} ·{' '}
                              <span className={PRIORITY_META[session.priority].textClass}>
                                {PRIORITY_META[session.priority].label} priority
                              </span>{' '}
                              · {done ? 'Completed' : 'Pending'}
                            </p>
                          </div>
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </section>

        {/* Unscheduled Chapters Panel */}
        <aside className="card-surface rounded-[22px] p-5">
          <div className="pb-3 border-b border-[var(--sn-border)]">
            <h2 className="text-base font-bold text-[var(--sn-ink)]">Unscheduled Chapters</h2>
            <p className="mt-0.5 text-xs text-[var(--sn-ink-muted)]">
              Sorted by priority, overdue status, and approaching deadlines.
            </p>
          </div>

          {unscheduledChapters.length === 0 ? (
            <div className="py-8 text-center">
              <p className="text-xs font-semibold text-[var(--sn-ink)]">
                {chapters.length === 0
                  ? 'No chapters added yet'
                  : 'All pending chapters are scheduled'}
              </p>
              <p className="mt-1 text-xs text-[var(--sn-ink-muted)] leading-relaxed">
                {chapters.length === 0
                  ? 'Add verified chapters or import a syllabus JSON/CSV in the Subjects section.'
                  : 'Nice work keeping your upcoming study plan organized.'}
              </p>
            </div>
          ) : (
            <div className="mt-3 divide-y divide-[var(--sn-border)]">
              {unscheduledChapters.slice(0, 12).map((ch) => {
                const subj = subjectMap.get(ch.subjectId);
                const overdue = ch.deadline !== '' && ch.deadline < todayKey;
                return (
                  <div key={ch.id} className="flex items-start justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="font-bn text-xs font-semibold text-[var(--sn-ink)] truncate">
                        {ch.chapterNumber ? `Ch. ${ch.chapterNumber}: ` : ''}
                        {ch.title}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[var(--sn-ink-muted)] tabular-nums">
                        {subj?.name ?? 'Subject'} ·{' '}
                        <span className={PRIORITY_META[ch.priority].textClass}>
                          {PRIORITY_META[ch.priority].label}
                        </span>
                        {ch.deadline
                          ? ` · ${overdue ? 'Overdue ' : 'Due '}${formatShortDate(ch.deadline)}`
                          : ''}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingSession(null);
                        setPreselect({ subjectId: ch.subjectId, chapterId: ch.id });
                        setSessionModalOpen(true);
                      }}
                      className="h-8 shrink-0 rounded-lg bg-[var(--sn-primary-soft)] px-2.5 text-[11px] font-semibold text-[var(--sn-primary-deep)] hover:opacity-90"
                    >
                      Schedule
                    </button>
                  </div>
                );
              })}
              {unscheduledChapters.length > 12 && (
                <p className="pt-3 text-center text-[11px] text-[var(--sn-ink-muted)] tabular-nums">
                  Showing top 12 of {unscheduledChapters.length} unscheduled chapters
                </p>
              )}
            </div>
          )}
        </aside>
      </div>

      {/* Modals */}
      <SessionModal
        open={sessionModalOpen}
        onClose={() => setSessionModalOpen(false)}
        defaultDate={selectedDate}
        initialSession={editingSession}
        preselectSubjectId={preselect.subjectId}
        preselectChapterId={preselect.chapterId}
        subjects={subjects}
        chapters={chapters}
        routineActivities={routineActivities}
        activeTemplateId={activeTemplateId}
        existingSessions={plannedSessions}
        timeFormat={settings.timeFormat}
        onSave={async (session) => {
          await savePlannedSession(session);
          showToast('success', editingSession ? 'Session updated' : 'Session scheduled');
        }}
        onDelete={async (id) => {
          await deletePlannedSession(id);
          showToast('info', 'Session deleted');
        }}
      />

      <SessionDetailModal
        session={detailSession}
        onClose={() => setDetailSession(null)}
        subject={detailSession ? subjectMap.get(detailSession.subjectId) : undefined}
        chapters={chapters}
        weekDates={weekDates}
        timeFormat={settings.timeFormat}
        onToggleComplete={handleToggleComplete}
        onMoveToDate={handleMoveToDate}
        onEdit={(s) => {
          setEditingSession(s);
          setSessionModalOpen(true);
        }}
        onDelete={async (id) => {
          await deletePlannedSession(id);
          showToast('info', 'Session deleted');
        }}
      />

      <WeeklyTemplatesModal
        open={templatesModalOpen}
        onClose={() => setTemplatesModalOpen(false)}
        weekDates={weekDates}
        currentWeekSessionCount={weekSessionCount}
        weeklyTemplates={weeklyTemplates}
      />
    </motion.div>
  );
}
