import { useEffect } from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { useAppData } from './hooks/useAppData';
import { ToastProvider } from './contexts/ToastContext';
import { TimerProvider } from './contexts/TimerContext';
import { AppShell } from './layouts/AppShell';
import { WeekPage } from './pages/WeekPage';
import { RoutinePage } from './pages/RoutinePage';
import { SubjectsPage } from './pages/SubjectsPage';
import { SubjectDetailPage } from './pages/SubjectDetailPage';
import { FocusPage } from './pages/FocusPage';
import { ProgressPage } from './pages/ProgressPage';
import { SettingsPage } from './pages/SettingsPage';

function StudyNestApp() {
  const {
    ready,
    initError,
    settings,
    routineTemplates,
    routineActivities,
    subjects,
    chapters,
    plannedSessions,
    weeklyTemplates,
    focusRecords,
  } = useAppData();

  // Apply theme preference to <html>
  useEffect(() => {
    const root = document.documentElement;
    const apply = () => {
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      const shouldDark =
        settings.theme === 'dark' || (settings.theme === 'system' && prefersDark);
      root.classList.toggle('dark', shouldDark);
    };
    apply();
    if (settings.theme === 'system') {
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      mq.addEventListener('change', apply);
      return () => mq.removeEventListener('change', apply);
    }
  }, [settings.theme]);

  // Apply font scale & reduced motion classes
  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove('font-scale-compact', 'font-scale-default', 'font-scale-comfortable');
    root.classList.add(`font-scale-${settings.fontSize || 'default'}`);
    root.classList.toggle('reduced-motion', Boolean(settings.reducedMotion || !settings.animationsEnabled));
  }, [settings.fontSize, settings.reducedMotion, settings.animationsEnabled]);

  if (initError) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[var(--sn-bg)] p-6 text-center">
        <div className="card-surface max-w-md rounded-2xl p-6">
          <h1 className="text-lg font-bold text-[var(--sn-ink)]">Unable to open local database</h1>
          <p className="mt-2 text-sm text-[var(--sn-ink-muted)]">{initError}</p>
        </div>
      </div>
    );
  }

  if (!ready) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[var(--sn-bg)]">
        <div className="text-center space-y-2">
          <div className="mx-auto h-9 w-9 animate-spin rounded-full border-3 border-[var(--sn-primary-soft)] border-t-[var(--sn-primary)]" />
          <p className="text-xs font-medium text-[var(--sn-ink-muted)]">Loading StudyNest…</p>
        </div>
      </div>
    );
  }

  return (
    <MotionConfig reducedMotion={settings.reducedMotion || !settings.animationsEnabled ? 'always' : 'user'}>
      <TimerProvider settings={settings}>
        <HashRouter>
          <AppShell
            settings={settings}
            subjects={subjects}
            chapters={chapters}
            routineActivities={routineActivities}
            plannedSessions={plannedSessions}
            focusRecords={focusRecords}
          >
            <Routes>
              <Route
                path="/"
                element={
                  <WeekPage
                    settings={settings}
                    subjects={subjects}
                    chapters={chapters}
                    routineActivities={routineActivities}
                    plannedSessions={plannedSessions}
                    weeklyTemplates={weeklyTemplates}
                    focusRecords={focusRecords}
                  />
                }
              />
              <Route
                path="/routine"
                element={
                  <RoutinePage
                    settings={settings}
                    routineTemplates={routineTemplates}
                    routineActivities={routineActivities}
                  />
                }
              />
              <Route
                path="/subjects"
                element={
                  <SubjectsPage
                    subjects={subjects}
                    chapters={chapters}
                    focusRecords={focusRecords}
                  />
                }
              />
              <Route
                path="/subjects/:subjectId"
                element={
                  <SubjectDetailPage
                    subjects={subjects}
                    chapters={chapters}
                    focusRecords={focusRecords}
                  />
                }
              />
              <Route
                path="/focus"
                element={
                  <FocusPage
                    settings={settings}
                    subjects={subjects}
                    chapters={chapters}
                    plannedSessions={plannedSessions}
                    focusRecords={focusRecords}
                  />
                }
              />
              <Route
                path="/progress"
                element={
                  <ProgressPage
                    settings={settings}
                    subjects={subjects}
                    chapters={chapters}
                    plannedSessions={plannedSessions}
                    focusRecords={focusRecords}
                  />
                }
              />
              <Route
                path="/settings"
                element={
                  <SettingsPage
                    settings={settings}
                    subjects={subjects}
                    chapters={chapters}
                    plannedSessions={plannedSessions}
                    focusRecords={focusRecords}
                  />
                }
              />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </AppShell>
        </HashRouter>
      </TimerProvider>
    </MotionConfig>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <StudyNestApp />
    </ToastProvider>
  );
}
