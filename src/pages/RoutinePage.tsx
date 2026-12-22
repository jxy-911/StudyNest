import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Copy, Edit3, Plus, RotateCcw, Trash2 } from 'lucide-react';
import {
  createRoutineTemplate,
  deleteRoutineActivity,
  makeId,
  resetDefaultRoutine,
  saveRoutineActivity,
  setActiveRoutineTemplate,
} from '../database/repository';
import { useToast } from '../contexts/ToastContext';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { Modal } from '../components/common/Modal';
import { RoutineActivityModal } from '../features/daily-routine/RoutineActivityModal';
import { CATEGORY_META, DAY_NAMES } from '../utils/constants';
import {
  calculateDayAllocation,
  getRoutineForDay,
  isTeacherDay,
} from '../utils/scheduleUtils';
import { formatDurationMinutes, formatTimeRange } from '../utils/timeUtils';
import type {
  RoutineActivity,
  RoutineTemplate,
  UserSettings,
  WeekdayIndex,
} from '../types/models';

const WEEKDAY_ORDER: WeekdayIndex[] = [6, 0, 1, 2, 3, 4, 5]; // Sat -> Fri

interface RoutinePageProps {
  settings: UserSettings;
  routineTemplates: RoutineTemplate[];
  routineActivities: RoutineActivity[];
}

export function RoutinePage({
  settings,
  routineTemplates,
  routineActivities,
}: RoutinePageProps) {
  const { showToast } = useToast();
  const [selectedDay, setSelectedDay] = useState<WeekdayIndex>(() => new Date().getDay() as WeekdayIndex);
  const [editingActivity, setEditingActivity] = useState<RoutineActivity | null>(null);
  const [activityModalOpen, setActivityModalOpen] = useState(false);
  const [newTplOpen, setNewTplOpen] = useState(false);
  const [newTplName, setNewTplName] = useState('');
  const [newTplDesc, setNewTplDesc] = useState('');
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  const activeTemplateId = settings.activeRoutineTemplateId || 'regular_school_day';

  const sortedTemplates = useMemo(
    () =>
      [...routineTemplates].sort((a, b) => {
        if (a.isDefault !== b.isDefault) return a.isDefault ? -1 : 1;
        return a.name.localeCompare(b.name);
      }),
    [routineTemplates]
  );

  const dayRoutine = useMemo(
    () => getRoutineForDay(routineActivities, activeTemplateId, selectedDay),
    [routineActivities, activeTemplateId, selectedDay]
  );

  const allocation = useMemo(
    () => calculateDayAllocation(routineActivities, activeTemplateId, selectedDay),
    [routineActivities, activeTemplateId, selectedDay]
  );

  const teacherFlag = isTeacherDay(selectedDay);

  const handleDuplicate = async (act: RoutineActivity) => {
    await saveRoutineActivity({
      ...act,
      id: makeId('ract'),
      title: `${act.title} (Copy)`,
      displayOrder: act.displayOrder + 1,
    });
    showToast('success', 'Activity duplicated');
  };

  const handleCreateTemplate = async () => {
    if (!newTplName.trim()) return;
    const tpl = await createRoutineTemplate(newTplName, newTplDesc, activeTemplateId);
    await setActiveRoutineTemplate(tpl.id);
    setNewTplName('');
    setNewTplDesc('');
    setNewTplOpen(false);
    showToast('success', 'Routine template created', `Switched to "${tpl.name}".`);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="space-y-6"
    >
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--sn-ink)]">
            Daily Routine
          </h1>
          <p className="mt-1 text-sm text-[var(--sn-ink-muted)]">
            Your permanent 24-hour structure with automatic teacher-day and regular-day evenings.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setResetConfirmOpen(true)}
            className="flex h-10 items-center gap-1.5 rounded-xl border border-[var(--sn-border)] bg-[var(--sn-surface)] px-3.5 text-xs font-semibold text-[var(--sn-ink-muted)] hover:bg-[var(--sn-surface-subtle)] hover:text-[var(--sn-ink)] whitespace-nowrap"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset Default</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingActivity(null);
              setActivityModalOpen(true);
            }}
            className="flex h-10 items-center gap-1.5 rounded-xl bg-[var(--sn-primary)] px-4 text-sm font-semibold text-white hover:bg-[var(--sn-primary-deep)] whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            <span>Add Activity</span>
          </button>
        </div>
      </div>

      {/* Template Switcher */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap items-center gap-1 rounded-xl bg-[var(--sn-surface-subtle)] p-1 border border-[var(--sn-border)]">
          {sortedTemplates.map((tpl) => {
            const active = tpl.id === activeTemplateId;
            return (
              <button
                key={tpl.id}
                type="button"
                onClick={async () => {
                  await setActiveRoutineTemplate(tpl.id);
                  showToast('info', 'Routine template active', tpl.name);
                }}
                className={`h-8 rounded-lg px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[var(--sn-surface)] text-[var(--sn-primary-deep)] shadow-sm'
                    : 'text-[var(--sn-ink-muted)] hover:text-[var(--sn-ink)]'
                }`}
              >
                {tpl.name}
              </button>
            );
          })}
        </div>
        <button
          type="button"
          onClick={() => setNewTplOpen(true)}
          className="h-9 rounded-xl border border-dashed border-[var(--sn-border)] px-3 text-xs font-medium text-[var(--sn-ink-muted)] hover:border-[var(--sn-primary)] hover:text-[var(--sn-primary-deep)] whitespace-nowrap"
        >
          + New template
        </button>
      </div>

      {/* Weekday Selector */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 sm:grid sm:grid-cols-7 sm:gap-2.5 sm:overflow-visible sm:pb-0">
        {WEEKDAY_ORDER.map((wd) => {
          const active = wd === selectedDay;
          const isTD = isTeacherDay(wd);
          return (
            <button
              key={wd}
              type="button"
              onClick={() => setSelectedDay(wd)}
              className={`flex flex-col items-center justify-center rounded-2xl px-3 py-2.5 min-w-[76px] sm:min-w-0 transition-colors shrink-0 ${
                active
                  ? 'bg-[var(--sn-primary)] text-white shadow-sm'
                  : 'card-surface text-[var(--sn-ink)] hover:bg-[var(--sn-surface-subtle)]'
              }`}
            >
              <span className="text-xs font-semibold">{DAY_NAMES[wd].short}</span>
              <span
                className={`mt-0.5 text-[10px] ${
                  active ? 'text-white/85' : 'text-[var(--sn-ink-muted)]'
                }`}
              >
                {isTD ? 'Teacher' : 'Regular'}
              </span>
            </button>
          );
        })}
      </div>

      {/* Allocation Summary Strip (keeps every academic category strictly separate) */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <SummaryMetric
          label="Independent Study"
          value={formatDurationMinutes(allocation.independentStudyMinutes)}
          hint={teacherFlag ? 'Morning blocks' : 'Morning + evening'}
        />
        <SummaryMetric
          label="Model Test"
          value={formatDurationMinutes(allocation.modelTestMinutes)}
          hint="6:00 PM – 7:00 PM"
        />
        <SummaryMetric
          label="Teacher Session"
          value={formatDurationMinutes(allocation.teacherSessionMinutes)}
          hint={allocation.teacherSessionMinutes > 0 ? '7:30 PM – 8:30 PM' : 'None today'}
        />
        <SummaryMetric
          label="Online Class"
          value={formatDurationMinutes(allocation.onlineClassMinutes)}
          hint={allocation.onlineClassMinutes > 0 ? '9:00 PM – 11:00 PM' : 'None today'}
        />
        <SummaryMetric
          label="Total Academic"
          value={formatDurationMinutes(allocation.totalAcademicMinutes)}
          hint={teacherFlag ? '7h self + 3h guided' : 'Full self-study day'}
          accent
        />
        <SummaryMetric
          label="Sleep / Rest"
          value={formatDurationMinutes(allocation.sleepRestMinutes)}
          hint="Scheduled rest"
        />
      </div>

      {/* 24-Hour Vertical Timeline */}
      <section className="card-surface rounded-[22px] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[var(--sn-border)]">
          <div>
            <h2 className="text-base font-bold text-[var(--sn-ink)]">
              {DAY_NAMES[selectedDay].full} Schedule
            </h2>
            <p className="text-xs text-[var(--sn-ink-muted)]">
              {teacherFlag ? 'Teacher Day evening variation' : 'Regular Study Day evening block'} · 24-hour coverage
            </p>
          </div>
          <span className="text-xs font-medium tabular-nums text-[var(--sn-ink-muted)]">
            {dayRoutine.length} blocks ·{' '}
            {formatDurationMinutes(
              dayRoutine.reduce((s, a) => s + (a.endMinutes - a.startMinutes), 0)
            )}
          </span>
        </div>

        {dayRoutine.length === 0 ? (
          <div className="py-12 text-center">
            <p className="text-sm font-semibold text-[var(--sn-ink)]">No activities on {DAY_NAMES[selectedDay].full}</p>
            <p className="mt-1 text-xs text-[var(--sn-ink-muted)]">
              Add study sessions, breaks, sleep, or classes to build this day&apos;s routine.
            </p>
          </div>
        ) : (
          <div className="mt-4 divide-y divide-[var(--sn-border)]">
            {dayRoutine.map((act) => {
              const meta = CATEGORY_META[act.category];
              const dur = act.endMinutes - act.startMinutes;
              return (
                <div
                  key={act.id}
                  className="group flex flex-col gap-2 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div className="w-[148px] shrink-0 pt-0.5 text-xs font-semibold tabular-nums text-[var(--sn-ink-muted)]">
                      {formatTimeRange(act.startMinutes, act.endMinutes, settings.timeFormat)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span
                          className="inline-block h-2 w-2 rounded-full shrink-0"
                          style={{ backgroundColor: meta.dotColor }}
                          aria-hidden="true"
                        />
                        <p className="text-sm font-semibold text-[var(--sn-ink)]">{act.title}</p>
                      </div>
                      <p className="mt-0.5 text-xs text-[var(--sn-ink-muted)] tabular-nums">
                        {meta.label} · {formatDurationMinutes(dur)}
                        {act.isStudyWindow ? ' · Schedulable window' : ''}
                        {act.notes ? ` · ${act.notes}` : ''}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 pl-[162px] sm:pl-0 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleDuplicate(act)}
                      aria-label={`Duplicate ${act.title}`}
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--sn-ink-muted)] hover:bg-[var(--sn-surface-subtle)] hover:text-[var(--sn-ink)]"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingActivity(act);
                        setActivityModalOpen(true);
                      }}
                      aria-label={`Edit ${act.title}`}
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--sn-ink-muted)] hover:bg-[var(--sn-surface-subtle)] hover:text-[var(--sn-primary-deep)]"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await deleteRoutineActivity(act.id);
                        showToast('info', 'Activity removed', act.title);
                      }}
                      aria-label={`Delete ${act.title}`}
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--sn-ink-muted)] hover:bg-[#FDEEEF] hover:text-[#C75C5C] dark:hover:bg-[#3A2022]"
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

      <RoutineActivityModal
        open={activityModalOpen}
        onClose={() => setActivityModalOpen(false)}
        templateId={activeTemplateId}
        initialActivity={editingActivity}
        defaultDays={[selectedDay]}
        allActivities={routineActivities}
        timeFormat={settings.timeFormat}
        onSave={async (activity) => {
          await saveRoutineActivity(activity);
          showToast('success', editingActivity ? 'Activity updated' : 'Activity added', activity.title);
        }}
        onDelete={async (id) => {
          await deleteRoutineActivity(id);
          showToast('info', 'Activity deleted');
        }}
      />

      <Modal
        open={newTplOpen}
        onClose={() => setNewTplOpen(false)}
        title="New Routine Template"
        subtitle="Clones your current template so you can customize freely."
        maxWidthClass="max-w-md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setNewTplOpen(false)}
              className="h-10 rounded-xl border border-[var(--sn-border)] px-4 text-sm font-medium text-[var(--sn-ink)]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleCreateTemplate}
              disabled={!newTplName.trim()}
              className="h-10 rounded-xl bg-[var(--sn-primary)] px-4 text-sm font-semibold text-white disabled:opacity-50"
            >
              Create Template
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="ntpl-name" className="block text-xs font-medium text-[var(--sn-ink-muted)]">
              Template name
            </label>
            <input
              id="ntpl-name"
              type="text"
              value={newTplName}
              onChange={(e) => setNewTplName(e.target.value)}
              placeholder="e.g., Exam Prep Week"
              className="h-11 w-full rounded-xl border border-[var(--sn-border)] bg-[var(--sn-surface)] px-3.5 text-sm text-[var(--sn-ink)]"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="ntpl-desc" className="block text-xs font-medium text-[var(--sn-ink-muted)]">
              Description (optional)
            </label>
            <input
              id="ntpl-desc"
              type="text"
              value={newTplDesc}
              onChange={(e) => setNewTplDesc(e.target.value)}
              placeholder="Brief note on when to use this template"
              className="h-11 w-full rounded-xl border border-[var(--sn-border)] bg-[var(--sn-surface)] px-3.5 text-sm text-[var(--sn-ink)]"
            />
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={resetConfirmOpen}
        onClose={() => setResetConfirmOpen(false)}
        title="Reset Default Routine?"
        description="This restores the Regular School Day template to your original permanent 24-hour timetable (including Saturday, Monday, and Tuesday teacher-day evenings). Your other templates, subjects, chapters, and study logs will remain untouched."
        confirmLabel="Restore Default"
        destructive
        onConfirm={async () => {
          await resetDefaultRoutine();
          showToast('success', 'Permanent routine restored');
        }}
      />
    </motion.div>
  );
}

function SummaryMetric({
  label,
  value,
  hint,
  accent = false,
}: {
  label: string;
  value: string;
  hint: string;
  accent?: boolean;
}) {
  return (
    <div
      className={`rounded-2xl p-3.5 border ${
        accent
          ? 'bg-[var(--sn-primary-soft)] border-[#C9DDFB] dark:border-[#2C4775]'
          : 'card-surface'
      }`}
    >
      <p className="text-[11px] font-medium text-[var(--sn-ink-muted)] truncate">{label}</p>
      <p
        className={`mt-1 text-lg font-bold tabular-nums leading-tight ${
          accent ? 'text-[var(--sn-primary-deep)]' : 'text-[var(--sn-ink)]'
        }`}
      >
        {value}
      </p>
      <p className="mt-0.5 text-[11px] text-[var(--sn-ink-muted)] truncate">{hint}</p>
    </div>
  );
}
