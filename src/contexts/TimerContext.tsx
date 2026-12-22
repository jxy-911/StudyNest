import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { makeId, recordFocusSession } from '../database/repository';
import type { ActiveTimerState, FocusSessionRecord, TimerMode, UserSettings } from '../types/models';
import { toLocalDateKey } from '../utils/timeUtils';
import { useToast } from './ToastContext';

const STORAGE_KEY = 'studynest_active_timer_v1';

function createInitialState(settings?: UserSettings): ActiveTimerState {
  const focusMin = settings?.pomodoroFocusMinutes ?? 25;
  return {
    mode: 'pomodoro',
    phase: 'focus',
    isRunning: false,
    isPaused: false,
    startedAtIso: null,
    segmentStartedAtMs: null,
    accumulatedFocusMs: 0,
    accumulatedPhaseMs: 0,
    targetDurationMs: focusMin * 60 * 1000,
    pomodoroCycle: 1,
    subjectId: null,
    chapterId: null,
    plannedSessionId: null,
    category: 'independent_study',
    focusMinutes: focusMin,
    shortBreakMinutes: settings?.pomodoroShortBreakMinutes ?? 5,
    longBreakMinutes: settings?.pomodoroLongBreakMinutes ?? 15,
    countdownMinutes: settings?.countdownDefaultMinutes ?? 45,
  };
}

function loadPersistedState(): ActiveTimerState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ActiveTimerState;
    if (typeof parsed.mode !== 'string' || typeof parsed.phase !== 'string') return null;
    return parsed;
  } catch {
    return null;
  }
}

interface TimerContextValue {
  timer: ActiveTimerState;
  displaySeconds: number;
  focusedSecondsNow: number;
  progressFraction: number;
  setMode: (mode: TimerMode) => void;
  setAssociation: (patch: {
    subjectId?: string | null;
    chapterId?: string | null;
    plannedSessionId?: string | null;
    category?: ActiveTimerState['category'];
  }) => void;
  setDurations: (patch: {
    focusMinutes?: number;
    shortBreakMinutes?: number;
    longBreakMinutes?: number;
    countdownMinutes?: number;
  }) => void;
  start: () => void;
  pause: () => void;
  resume: () => void;
  reset: () => void;
  skipBreak: () => void;
  finishAndSave: () => Promise<FocusSessionRecord | null>;
}

const TimerContext = createContext<TimerContextValue | null>(null);

export function useTimer() {
  const ctx = useContext(TimerContext);
  if (!ctx) throw new Error('useTimer must be used inside TimerProvider');
  return ctx;
}

export function TimerProvider({
  children,
  settings,
}: {
  children: ReactNode;
  settings: UserSettings;
}) {
  const { showToast } = useToast();
  const [timer, setTimer] = useState<ActiveTimerState>(() => {
    return loadPersistedState() ?? createInitialState(settings);
  });
  const [nowMs, setNowMs] = useState(() => Date.now());

  // Persist active timer state to localStorage on every change
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(timer));
    } catch {
      // Ignore quota errors
    }
  }, [timer]);

  // Keep ticking from timestamps even after tab suspension
  useEffect(() => {
    if (!timer.isRunning || timer.isPaused) return;
    const id = window.setInterval(() => {
      setNowMs(Date.now());
    }, 500);
    return () => window.clearInterval(id);
  }, [timer.isRunning, timer.isPaused]);

  // Immediately refresh timestamp when returning to a backgrounded tab
  useEffect(() => {
    const onVis = () => {
      if (document.visibilityState === 'visible') {
        setNowMs(Date.now());
      }
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  const notify = useCallback(
    (title: string, body: string) => {
      if (
        settings.notificationsEnabled &&
        typeof Notification !== 'undefined' &&
        Notification.permission === 'granted'
      ) {
        try {
          new Notification(title, { body });
        } catch {
          // Ignore browser restriction
        }
      }
      showToast('info', title, body);
    },
    [settings.notificationsEnabled, showToast]
  );

  const runningDeltaMs =
    timer.isRunning && !timer.isPaused && timer.segmentStartedAtMs !== null
      ? Math.max(0, nowMs - timer.segmentStartedAtMs)
      : 0;

  const phaseElapsedMs = timer.accumulatedPhaseMs + runningDeltaMs;
  const focusedMsNow =
    timer.accumulatedFocusMs + (timer.phase === 'focus' ? runningDeltaMs : 0);

  // Auto-advance Pomodoro / Countdown when target duration is reached
  useEffect(() => {
    if (!timer.isRunning || timer.isPaused) return;
    if (timer.mode === 'stopwatch') return;
    if (phaseElapsedMs < timer.targetDurationMs) return;

    if (timer.mode === 'countdown') {
      const completedFocusMs =
        timer.accumulatedFocusMs +
        Math.max(0, timer.targetDurationMs - timer.accumulatedPhaseMs);
      const startedIso = timer.startedAtIso ?? new Date(Date.now() - completedFocusMs).toISOString();
      const endDate = new Date();
      const startDate = new Date(startedIso);
      const record: FocusSessionRecord = {
        id: makeId('focus'),
        date: toLocalDateKey(endDate),
        startedAt: startedIso,
        endedAt: endDate.toISOString(),
        startMinutes: startDate.getHours() * 60 + startDate.getMinutes(),
        endMinutes: endDate.getHours() * 60 + endDate.getMinutes(),
        focusedSeconds: Math.round(completedFocusMs / 1000),
        subjectId: timer.subjectId,
        chapterId: timer.chapterId,
        plannedSessionId: timer.plannedSessionId,
        category: timer.category,
        timerMode: 'countdown',
        status: 'completed',
      };
      recordFocusSession(record).catch(() => {});
      notify('Countdown complete', 'Your focused session has been saved.');
      setTimer((prev) => ({
        ...prev,
        isRunning: false,
        isPaused: false,
        startedAtIso: null,
        segmentStartedAtMs: null,
        accumulatedFocusMs: 0,
        accumulatedPhaseMs: 0,
        targetDurationMs: prev.countdownMinutes * 60 * 1000,
      }));
      return;
    }

    // Pomodoro transitions
    if (timer.phase === 'focus') {
      const isLongBreak =
        timer.pomodoroCycle % Math.max(1, settings.pomodoroCyclesBeforeLongBreak || 4) === 0;
      const nextPhase = isLongBreak ? 'long_break' : 'short_break';
      const nextDurationMs =
        (isLongBreak ? timer.longBreakMinutes : timer.shortBreakMinutes) * 60 * 1000;
      const nextFocusMs =
        timer.accumulatedFocusMs +
        Math.max(0, timer.targetDurationMs - timer.accumulatedPhaseMs);
      notify(
        isLongBreak ? 'Focus cycle complete — Long break' : 'Focus session complete — Short break',
        `Take ${isLongBreak ? timer.longBreakMinutes : timer.shortBreakMinutes} minutes to recharge.`
      );
      setTimer((prev) => ({
        ...prev,
        phase: nextPhase,
        accumulatedFocusMs: nextFocusMs,
        accumulatedPhaseMs: 0,
        segmentStartedAtMs: Date.now(),
        targetDurationMs: nextDurationMs,
      }));
    } else {
      notify('Break finished', 'Ready to return to focused study?');
      setTimer((prev) => ({
        ...prev,
        phase: 'focus',
        pomodoroCycle: prev.pomodoroCycle + 1,
        accumulatedPhaseMs: 0,
        segmentStartedAtMs: null,
        isRunning: false,
        isPaused: false,
        targetDurationMs: prev.focusMinutes * 60 * 1000,
      }));
    }
  }, [
    phaseElapsedMs,
    timer,
    settings.pomodoroCyclesBeforeLongBreak,
    notify,
  ]);

  const setMode = useCallback((mode: TimerMode) => {
    setTimer((prev) => {
      if (prev.isRunning) return prev;
      const target =
        mode === 'pomodoro'
          ? prev.focusMinutes * 60 * 1000
          : mode === 'countdown'
            ? prev.countdownMinutes * 60 * 1000
            : 0;
      return {
        ...prev,
        mode,
        phase: 'focus',
        accumulatedFocusMs: 0,
        accumulatedPhaseMs: 0,
        startedAtIso: null,
        segmentStartedAtMs: null,
        isPaused: false,
        targetDurationMs: target,
        pomodoroCycle: 1,
      };
    });
  }, []);

  const setAssociation = useCallback(
    (patch: {
      subjectId?: string | null;
      chapterId?: string | null;
      plannedSessionId?: string | null;
      category?: ActiveTimerState['category'];
    }) => {
      setTimer((prev) => ({ ...prev, ...patch }));
    },
    []
  );

  const setDurations = useCallback(
    (patch: {
      focusMinutes?: number;
      shortBreakMinutes?: number;
      longBreakMinutes?: number;
      countdownMinutes?: number;
    }) => {
      setTimer((prev) => {
        const next = { ...prev, ...patch };
        if (!prev.isRunning) {
          if (next.mode === 'pomodoro' && next.phase === 'focus') {
            next.targetDurationMs = next.focusMinutes * 60 * 1000;
          } else if (next.mode === 'countdown') {
            next.targetDurationMs = next.countdownMinutes * 60 * 1000;
          }
        }
        return next;
      });
    },
    []
  );

  const start = useCallback(() => {
    const now = Date.now();
    setNowMs(now);
    setTimer((prev) => {
      const target =
        prev.mode === 'pomodoro'
          ? (prev.phase === 'focus'
              ? prev.focusMinutes
              : prev.phase === 'short_break'
                ? prev.shortBreakMinutes
                : prev.longBreakMinutes) *
            60 *
            1000
          : prev.mode === 'countdown'
            ? prev.countdownMinutes * 60 * 1000
            : 0;
      return {
        ...prev,
        isRunning: true,
        isPaused: false,
        startedAtIso: prev.startedAtIso ?? new Date(now).toISOString(),
        segmentStartedAtMs: now,
        targetDurationMs: prev.accumulatedPhaseMs > 0 ? prev.targetDurationMs : target,
      };
    });
  }, []);

  const pause = useCallback(() => {
    const now = Date.now();
    setNowMs(now);
    setTimer((prev) => {
      if (!prev.isRunning || prev.isPaused) return prev;
      const delta = prev.segmentStartedAtMs ? Math.max(0, now - prev.segmentStartedAtMs) : 0;
      return {
        ...prev,
        isPaused: true,
        segmentStartedAtMs: null,
        accumulatedPhaseMs: prev.accumulatedPhaseMs + delta,
        accumulatedFocusMs:
          prev.accumulatedFocusMs + (prev.phase === 'focus' ? delta : 0),
      };
    });
  }, []);

  const resume = useCallback(() => {
    const now = Date.now();
    setNowMs(now);
    setTimer((prev) => {
      if (!prev.isRunning || !prev.isPaused) return prev;
      return {
        ...prev,
        isPaused: false,
        segmentStartedAtMs: now,
      };
    });
  }, []);

  const reset = useCallback(() => {
    setTimer((prev) => ({
      ...prev,
      phase: 'focus',
      isRunning: false,
      isPaused: false,
      startedAtIso: null,
      segmentStartedAtMs: null,
      accumulatedFocusMs: 0,
      accumulatedPhaseMs: 0,
      pomodoroCycle: 1,
      targetDurationMs:
        prev.mode === 'pomodoro'
          ? prev.focusMinutes * 60 * 1000
          : prev.mode === 'countdown'
            ? prev.countdownMinutes * 60 * 1000
            : 0,
    }));
  }, []);

  const skipBreak = useCallback(() => {
    setTimer((prev) => ({
      ...prev,
      phase: 'focus',
      isRunning: false,
      isPaused: false,
      segmentStartedAtMs: null,
      accumulatedPhaseMs: 0,
      pomodoroCycle: prev.pomodoroCycle + 1,
      targetDurationMs: prev.focusMinutes * 60 * 1000,
    }));
  }, []);

  const finishAndSave = useCallback(async (): Promise<FocusSessionRecord | null> => {
    const now = Date.now();
    const delta =
      timer.isRunning && !timer.isPaused && timer.segmentStartedAtMs
        ? Math.max(0, now - timer.segmentStartedAtMs)
        : 0;
    const totalFocusMs = timer.accumulatedFocusMs + (timer.phase === 'focus' ? delta : 0);
    const focusedSeconds = Math.round(totalFocusMs / 1000);

    if (focusedSeconds < 5) {
      reset();
      showToast('warning', 'Session too short to log', 'Focus for at least 5 seconds to record a session.');
      return null;
    }

    const endDate = new Date(now);
    const startedIso = timer.startedAtIso ?? new Date(now - totalFocusMs).toISOString();
    const startDate = new Date(startedIso);
    const isFull =
      timer.mode !== 'stopwatch' &&
      timer.phase === 'focus' &&
      timer.accumulatedPhaseMs + delta >= timer.targetDurationMs;

    const record: FocusSessionRecord = {
      id: makeId('focus'),
      date: toLocalDateKey(endDate),
      startedAt: startedIso,
      endedAt: endDate.toISOString(),
      startMinutes: startDate.getHours() * 60 + startDate.getMinutes(),
      endMinutes: endDate.getHours() * 60 + endDate.getMinutes(),
      focusedSeconds,
      subjectId: timer.subjectId,
      chapterId: timer.chapterId,
      plannedSessionId: timer.plannedSessionId,
      category: timer.category,
      timerMode: timer.mode,
      status: isFull || timer.mode === 'stopwatch' ? 'completed' : 'partial',
    };

    await recordFocusSession(record);
    reset();
    showToast(
      'success',
      'Focus session saved',
      `Recorded ${focusedSeconds < 60 ? `${focusedSeconds}s` : `${Math.round(focusedSeconds / 60)}m`} of actual focus time.`
    );
    return record;
  }, [timer, reset, showToast]);

  const value = useMemo<TimerContextValue>(() => {
    const displaySeconds =
      timer.mode === 'stopwatch'
        ? Math.floor(phaseElapsedMs / 1000)
        : Math.max(0, Math.ceil((timer.targetDurationMs - phaseElapsedMs) / 1000));

    const progressFraction =
      timer.mode === 'stopwatch'
        ? ((phaseElapsedMs / 1000) % 60) / 60
        : timer.targetDurationMs > 0
          ? Math.min(1, Math.max(0, phaseElapsedMs / timer.targetDurationMs))
          : 0;

    return {
      timer,
      displaySeconds,
      focusedSecondsNow: Math.floor(focusedMsNow / 1000),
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
    };
  }, [
    timer,
    phaseElapsedMs,
    focusedMsNow,
    setMode,
    setAssociation,
    setDurations,
    start,
    pause,
    resume,
    reset,
    skipBreak,
    finishAndSave,
  ]);

  return <TimerContext.Provider value={value}>{children}</TimerContext.Provider>;
}
