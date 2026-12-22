import { type ReactNode, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  CalendarDays,
  Clock3,
  BookOpen,
  Timer,
  BarChart3,
  Settings,
  Brain,
} from 'lucide-react';
import { useTimer } from '../contexts/TimerContext';
import { formatClockSeconds } from '../utils/timeUtils';
import { OfflineIndicator } from '../components/common/OfflineIndicator';
import { PWAInstallButton } from '../components/common/PWAInstallButton';
import { StudyStrategistModal } from '../features/ai/StudyStrategistModal';
import type {
  Chapter,
  FocusSessionRecord,
  PlannedSession,
  RoutineActivity,
  Subject,
  UserSettings,
} from '../types/models';

const NAV_ITEMS = [
  { to: '/', label: 'Week', icon: CalendarDays, end: true },
  { to: '/routine', label: 'Routine', icon: Clock3, end: false },
  { to: '/subjects', label: 'Subjects', icon: BookOpen, end: false },
  { to: '/focus', label: 'Focus', icon: Timer, end: false },
  { to: '/progress', label: 'Progress', icon: BarChart3, end: false },
];

interface AppShellProps {
  children: ReactNode;
  settings: UserSettings;
  subjects: Subject[];
  chapters: Chapter[];
  routineActivities: RoutineActivity[];
  plannedSessions: PlannedSession[];
  focusRecords: FocusSessionRecord[];
}

export function AppShell({
  children,
  settings,
  subjects,
  chapters,
  routineActivities,
  plannedSessions,
  focusRecords,
}: AppShellProps) {
  const location = useLocation();
  const { timer, displaySeconds } = useTimer();
  const [strategistOpen, setStrategistOpen] = useState(false);

  const activeTimerBadge = timer.isRunning && location.pathname !== '/focus';

  return (
    <div className="min-h-dvh bg-[var(--sn-bg)] text-[var(--sn-ink)] flex flex-col lg:flex-row">
      {/* Desktop / Tablet Sidebar */}
      <aside className="hidden lg:flex lg:w-[244px] lg:shrink-0 lg:flex-col lg:fixed lg:inset-y-0 lg:left-0 border-r border-[var(--sn-border)] bg-[var(--sn-surface)] px-4 py-6 z-30">
        <div className="flex items-center gap-3 px-2.5 mb-8">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--sn-primary)] text-white shadow-sm">
            <BookOpen className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <span className="block text-lg font-extrabold tracking-tight text-[var(--sn-ink)] leading-none">
              StudyNest
            </span>
            <span className="mt-1 block text-[11px] font-medium text-[var(--sn-ink-muted)] truncate">
              Academic workspace
            </span>
          </div>
        </div>

        <nav aria-label="Primary navigation" className="flex flex-1 flex-col gap-1">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'bg-[var(--sn-primary-soft)] text-[var(--sn-primary-deep)] font-semibold'
                    : 'text-[var(--sn-ink-muted)] hover:bg-[var(--sn-surface-subtle)] hover:text-[var(--sn-ink)]'
                }`
              }
            >
              <span className="flex items-center gap-3">
                <Icon className="h-[18px] w-[18px] shrink-0" />
                <span>{label}</span>
              </span>
              {label === 'Focus' && activeTimerBadge && (
                <span className="text-[11px] font-semibold tabular-nums text-[var(--sn-primary-deep)]">
                  {formatClockSeconds(displaySeconds)}
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="mt-4 space-y-2 border-t border-[var(--sn-border)] pt-4">
          <button
            type="button"
            onClick={() => setStrategistOpen(true)}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-[var(--sn-ink-muted)] transition-colors hover:bg-[var(--sn-primary-soft)] hover:text-[var(--sn-primary-deep)]"
          >
            <Brain className="h-[18px] w-[18px] shrink-0" />
            <span>Study Strategist</span>
          </button>

          <NavLink
            to="/settings"
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                isActive
                  ? 'bg-[var(--sn-primary-soft)] text-[var(--sn-primary-deep)] font-semibold'
                  : 'text-[var(--sn-ink-muted)] hover:bg-[var(--sn-surface-subtle)] hover:text-[var(--sn-ink)]'
              }`
            }
          >
            <Settings className="h-[18px] w-[18px] shrink-0" />
            <span>Settings</span>
          </NavLink>

          <div className="px-1 pt-1">
            <PWAInstallButton compact />
          </div>
        </div>
      </aside>

      {/* Mobile / Tablet Compact Top Bar (keeps mobile sticky height <= 15% combined with bottom nav) */}
      <header className="sticky top-0 z-30 flex h-13 items-center justify-between gap-4 border-b border-[var(--sn-border)] bg-[var(--sn-surface)]/95 px-4 backdrop-blur-md lg:hidden">
        <NavLink to="/" className="text-base font-extrabold tracking-tight text-[var(--sn-ink)] whitespace-nowrap shrink-0">
          StudyNest
        </NavLink>
        <div className="flex items-center gap-1.5 shrink-0">
          {activeTimerBadge && (
            <NavLink
              to="/focus"
              className="rounded-lg bg-[var(--sn-primary-soft)] px-2.5 py-1 text-xs font-semibold tabular-nums text-[var(--sn-primary-deep)] whitespace-nowrap shrink-0"
            >
              {formatClockSeconds(displaySeconds)}
            </NavLink>
          )}
          <button
            type="button"
            onClick={() => setStrategistOpen(true)}
            aria-label="Open Study Strategist"
            className="flex h-9 w-9 items-center justify-center rounded-xl text-[var(--sn-ink-muted)] hover:bg-[var(--sn-surface-subtle)] hover:text-[var(--sn-primary-deep)]"
          >
            <Brain className="h-[18px] w-[18px]" />
          </button>
          <NavLink
            to="/settings"
            aria-label="Settings"
            className={({ isActive }) =>
              `flex h-9 w-9 items-center justify-center rounded-xl transition-colors ${
                isActive
                  ? 'bg-[var(--sn-primary-soft)] text-[var(--sn-primary-deep)]'
                  : 'text-[var(--sn-ink-muted)] hover:bg-[var(--sn-surface-subtle)] hover:text-[var(--sn-ink)]'
              }`
            }
          >
            <Settings className="h-[18px] w-[18px]" />
          </NavLink>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 lg:pl-[244px] pb-20 lg:pb-8 min-w-0">
        <div className="mx-auto w-full max-w-[1220px] px-4 py-5 sm:px-6 lg:px-8 lg:py-7">
          {children}
        </div>
      </main>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-0 left-0 right-0 z-30 border-t border-[var(--sn-border)] bg-[var(--sn-surface)]/95 backdrop-blur-md pb-safe lg:hidden"
      >
        <div className="grid grid-cols-5 h-14 items-center">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-0.5 h-full min-w-[44px] transition-colors ${
                  isActive
                    ? 'text-[var(--sn-primary)]'
                    : 'text-[var(--sn-ink-muted)] hover:text-[var(--sn-ink)]'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon className="h-5 w-5" strokeWidth={isActive ? 2.4 : 1.9} />
                  <span className={`text-[10px] leading-tight whitespace-nowrap ${isActive ? 'font-semibold' : 'font-medium'}`}>
                    {label}
                  </span>
                </>
              )}
            </NavLink>
          ))}
        </div>
      </nav>

      <OfflineIndicator />

      <StudyStrategistModal
        open={strategistOpen}
        onClose={() => setStrategistOpen(false)}
        settings={settings}
        subjects={subjects}
        chapters={chapters}
        routineActivities={routineActivities}
        plannedSessions={plannedSessions}
        focusRecords={focusRecords}
      />
    </div>
  );
}
