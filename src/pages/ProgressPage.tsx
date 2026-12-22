import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  computeChapterCompletionData,
  computeDailyStats,
  computeDailyTrendData,
  computeMonthlyComparisonData,
  computeSubjectDistribution,
  computeWeeklyBarData,
  getMonthDatePrefix,
  type AnalyticsScope,
} from '../utils/analyticsUtils';
import { getWeekDates } from '../utils/scheduleUtils';
import { formatDurationMinutes, toLocalDateKey } from '../utils/timeUtils';
import type {
  Chapter,
  FocusSessionRecord,
  PlannedSession,
  Subject,
  UserSettings,
} from '../types/models';

interface ProgressPageProps {
  settings: UserSettings;
  subjects: Subject[];
  chapters: Chapter[];
  plannedSessions: PlannedSession[];
  focusRecords: FocusSessionRecord[];
}

export function ProgressPage({
  settings,
  subjects,
  chapters,
  plannedSessions,
  focusRecords,
}: ProgressPageProps) {
  const [scope, setScope] = useState<AnalyticsScope>('self_study');
  const todayKey = toLocalDateKey(new Date());
  const monthPrefix = getMonthDatePrefix();
  const weekDates = useMemo(
    () => getWeekDates(todayKey, settings.weekStartsOn),
    [todayKey, settings.weekStartsOn]
  );
  const weekSet = useMemo(() => new Set(weekDates), [weekDates]);

  const daily = useMemo(
    () => computeDailyStats(todayKey, plannedSessions, focusRecords, scope),
    [todayKey, plannedSessions, focusRecords, scope]
  );

  const weeklyBarData = useMemo(
    () => computeWeeklyBarData(weekDates, plannedSessions, focusRecords, scope),
    [weekDates, plannedSessions, focusRecords, scope]
  );

  const weeklyPlannedMins = weeklyBarData.reduce((s, d) => s + d.plannedMinutes, 0);
  const weeklyActualMins = weeklyBarData.reduce((s, d) => s + d.actualMinutes, 0);
  const weeklyActiveDays = weeklyBarData.filter((d) => d.actualMinutes > 0).length;
  const weeklyCompletedSessions = plannedSessions.filter(
    (s) => weekSet.has(s.date) && s.status === 'completed'
  ).length;

  const monthlyActualMins = Math.round(
    focusRecords
      .filter((r) => {
        if (!r.date.startsWith(monthPrefix)) return false;
        if (scope === 'self_study') {
          return r.category === 'independent_study' || r.category === 'model_test';
        }
        return true;
      })
      .reduce((s, r) => s + r.focusedSeconds, 0) / 60
  );

  const completedChapters = chapters.filter((c) => c.status === 'completed').length;
  const pendingChapters = chapters.length - completedChapters;

  const subjectDist = useMemo(
    () => computeSubjectDistribution(subjects, focusRecords, null, scope),
    [subjects, focusRecords, scope]
  );

  const chapterCompletion = useMemo(
    () => computeChapterCompletionData(subjects, chapters),
    [subjects, chapters]
  );

  const dailyTrend = useMemo(
    () => computeDailyTrendData(14, todayKey, focusRecords, scope),
    [todayKey, focusRecords, scope]
  );

  const monthlyTrend = useMemo(
    () => computeMonthlyComparisonData(focusRecords, scope, 4),
    [focusRecords, scope]
  );

  const tooltipStyle = {
    backgroundColor: 'var(--sn-surface)',
    border: '1px solid var(--sn-border)',
    borderRadius: 12,
    fontSize: 12,
    color: 'var(--sn-ink)',
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="space-y-6"
    >
      {/* Header + Scope Toggle */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--sn-ink)]">
            Progress &amp; Analytics
          </h1>
          <p className="mt-1 text-sm text-[var(--sn-ink-muted)]">
            Calculated exclusively from your real study logs and chapter records.
          </p>
        </div>

        <div
          role="group"
          aria-label="Analytics scope"
          className="inline-flex rounded-xl bg-[var(--sn-surface-subtle)] p-1 border border-[var(--sn-border)] self-start sm:self-auto"
        >
          <button
            type="button"
            onClick={() => setScope('self_study')}
            className={`h-8 rounded-lg px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
              scope === 'self_study'
                ? 'bg-[var(--sn-surface)] text-[var(--sn-primary-deep)] shadow-sm'
                : 'text-[var(--sn-ink-muted)] hover:text-[var(--sn-ink)]'
            }`}
          >
            Pure Self-Study
          </button>
          <button
            type="button"
            onClick={() => setScope('total_academic')}
            className={`h-8 rounded-lg px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
              scope === 'total_academic'
                ? 'bg-[var(--sn-surface)] text-[var(--sn-primary-deep)] shadow-sm'
                : 'text-[var(--sn-ink-muted)] hover:text-[var(--sn-ink)]'
            }`}
          >
            Total Academic
          </button>
        </div>
      </div>

      {/* Daily Stats Row */}
      <section className="space-y-2.5">
        <h2 className="text-sm font-bold text-[var(--sn-ink)]">Today</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <StatCard label="Planned" value={formatDurationMinutes(daily.plannedMinutes)} />
          <StatCard label="Actual Focused" value={formatDurationMinutes(daily.actualFocusedMinutes)} highlight />
          <StatCard label="Model Test" value={formatDurationMinutes(daily.modelTestMinutes)} />
          <StatCard label="Online Class" value={formatDurationMinutes(daily.onlineClassMinutes)} />
          <StatCard label="Completed" value={`${daily.completedSessions}`} />
          <StatCard label="Remaining" value={`${daily.remainingSessions}`} />
        </div>
      </section>

      {/* Weekly & Monthly Highlights */}
      <section className="space-y-2.5">
        <h2 className="text-sm font-bold text-[var(--sn-ink)]">This Week &amp; Month</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <StatCard label="Week Planned" value={formatDurationMinutes(weeklyPlannedMins)} />
          <StatCard label="Week Actual" value={formatDurationMinutes(weeklyActualMins)} highlight />
          <StatCard label="Consistency" value={`${weeklyActiveDays}/7 days`} />
          <StatCard label="Week Sessions Done" value={`${weeklyCompletedSessions}`} />
          <StatCard label="Month Actual" value={formatDurationMinutes(monthlyActualMins)} />
          <StatCard label="Chapters Done" value={`${completedChapters}/${completedChapters + pendingChapters}`} />
        </div>
      </section>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* 1. Weekly Study Hours Bar Chart */}
        <ChartCard title="Weekly Study Hours" subtitle="Actual focused hours logged per day">
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={weeklyBarData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--sn-border)" vertical={false} />
              <XAxis dataKey="day" tick={{ fontSize: 11, fill: 'var(--sn-ink-muted)' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: 'var(--sn-ink-muted)' }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={tooltipStyle} formatter={(v) => [`${v} hrs`, 'Actual']} />
              <Bar dataKey="actualHours" fill="#4387E8" radius={[8, 8, 0, 0]} maxBarSize={36} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* 2. Planned vs Actual Comparison */}
        <ChartCard title="Planned vs Actual" subtitle="Weekly planned study hours compared with actual recorded hours">
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={weeklyBarData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--sn-border)" vertical={false} />
              <XAxis dataKey="day" tick={{ fontSize: 11, fill: 'var(--sn-ink-muted)' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: 'var(--sn-ink-muted)' }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={tooltipStyle} />
              <Bar dataKey="plannedHours" name="Planned (h)" fill="#CBE0FF" radius={[6, 6, 0, 0]} maxBarSize={20} />
              <Bar dataKey="actualHours" name="Actual (h)" fill="#4387E8" radius={[6, 6, 0, 0]} maxBarSize={20} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* 3. Subject-wise Study Distribution */}
        <ChartCard title="Subject Distribution" subtitle="Share of actual focused minutes across subjects">
          {subjectDist.length === 0 ? (
            <EmptyChartMessage message="Complete a focus session tagged with a subject to see distribution." />
          ) : (
            <div className="flex flex-col items-center gap-4 sm:flex-row">
              <div className="h-[220px] w-full sm:w-[220px] shrink-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={subjectDist}
                      dataKey="minutes"
                      nameKey="name"
                      innerRadius={52}
                      outerRadius={86}
                      paddingAngle={2}
                    >
                      {subjectDist.map((entry) => (
                        <Cell key={entry.subjectId} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={tooltipStyle}
                      formatter={(v) => [formatDurationMinutes(Number(v)), 'Focused']}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="w-full space-y-1.5 text-xs">
                {subjectDist.slice(0, 7).map((item) => (
                  <div key={item.subjectId} className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 min-w-0">
                      <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                      <span className="truncate text-[var(--sn-ink)]">{item.name}</span>
                    </span>
                    <span className="font-semibold tabular-nums text-[var(--sn-ink-muted)] shrink-0">
                      {formatDurationMinutes(item.minutes)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </ChartCard>

        {/* 4. Chapter Completion Chart */}
        <ChartCard title="Chapter Completion" subtitle="Completed vs in-progress vs pending chapters per subject">
          {chapters.length === 0 ? (
            <EmptyChartMessage message="Add chapters under Subjects to track syllabus completion progress." />
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart
                data={chapterCompletion.filter((c) => c.total > 0)}
                margin={{ top: 8, right: 8, left: -18, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="var(--sn-border)" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 10, fill: 'var(--sn-ink-muted)' }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: 'var(--sn-ink-muted)' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="completed" name="Completed" stackId="a" fill="#75B995" maxBarSize={28} />
                <Bar dataKey="inProgress" name="In Progress" stackId="a" fill="#4387E8" maxBarSize={28} />
                <Bar dataKey="notStarted" name="Not Started" stackId="a" fill="#DCE6F5" radius={[6, 6, 0, 0]} maxBarSize={28} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        {/* 5. Daily Study Trend (14 days) */}
        <ChartCard title="Daily Study Trend" subtitle="Actual focused hours over the last 14 days">
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={dailyTrend} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--sn-border)" vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 10, fill: 'var(--sn-ink-muted)' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: 'var(--sn-ink-muted)' }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={tooltipStyle} formatter={(v) => [`${v} hrs`, 'Focused']} />
              <Line
                type="monotone"
                dataKey="hours"
                stroke="#4387E8"
                strokeWidth={2.5}
                dot={{ r: 3, fill: '#4387E8' }}
                activeDot={{ r: 5 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* 6. Monthly Study Trend */}
        <ChartCard title="Monthly Comparison" subtitle="Actual focused study hours across the last 4 months">
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={monthlyTrend} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--sn-border)" vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: 'var(--sn-ink-muted)' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: 'var(--sn-ink-muted)' }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={tooltipStyle} formatter={(v) => [`${v} hrs`, 'Focused']} />
              <Bar dataKey="hours" fill="#2867C7" radius={[8, 8, 0, 0]} maxBarSize={44} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>
    </motion.div>
  );
}

function StatCard({
  label,
  value,
  highlight = false,
}: {
  label: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <div
      className={`rounded-2xl p-3.5 border ${
        highlight
          ? 'bg-[var(--sn-primary-soft)] border-[#C9DDFB] dark:border-[#2C4775]'
          : 'card-surface'
      }`}
    >
      <p className="text-[11px] font-medium text-[var(--sn-ink-muted)] truncate">{label}</p>
      <p
        className={`mt-1 text-lg font-bold tabular-nums ${
          highlight ? 'text-[var(--sn-primary-deep)]' : 'text-[var(--sn-ink)]'
        }`}
      >
        {value}
      </p>
    </div>
  );
}

function ChartCard({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <section className="card-surface rounded-[22px] p-5 sm:p-6">
      <h3 className="text-sm font-bold text-[var(--sn-ink)]">{title}</h3>
      <p className="mt-0.5 text-xs text-[var(--sn-ink-muted)] mb-4">{subtitle}</p>
      {children}
    </section>
  );
}

function EmptyChartMessage({ message }: { message: string }) {
  return (
    <div className="flex h-[220px] items-center justify-center rounded-xl border border-dashed border-[var(--sn-border)] px-6 text-center text-xs text-[var(--sn-ink-muted)]">
      {message}
    </div>
  );
}
