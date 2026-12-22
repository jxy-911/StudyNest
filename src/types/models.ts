export type WeekdayIndex = 0 | 1 | 2 | 3 | 4 | 5 | 6; // 0 = Sun, 1 = Mon, ..., 6 = Sat

export type ActivityCategory =
  | 'independent_study'
  | 'model_test'
  | 'online_class'
  | 'teacher_session'
  | 'sleep'
  | 'meal'
  | 'break'
  | 'free';

export type Priority = 'high' | 'medium' | 'low';

export type ChapterStatus = 'not_started' | 'in_progress' | 'completed';

export type SessionStatus = 'planned' | 'completed' | 'missed';

export type TimerMode = 'pomodoro' | 'stopwatch' | 'countdown';

export type ThemePreference = 'light' | 'dark' | 'system';

export type FontSizePreference = 'compact' | 'default' | 'comfortable';

export type TimeFormatPreference = '12h' | '24h';

export type RoutineTemplateId = 'regular_school_day' | 'holiday' | 'weekend' | string;

export interface RoutineTemplate {
  id: RoutineTemplateId;
  name: string;
  description: string;
  isDefault: boolean;
  isActive: boolean;
  createdAt: string;
}

export interface RoutineActivity {
  id: string;
  templateId: RoutineTemplateId;
  title: string;
  category: ActivityCategory;
  startMinutes: number; // 0..1439 (minutes from 12:00 AM)
  endMinutes: number;   // 1..1440 (1440 = 12:00 AM end of day)
  daysOfWeek: WeekdayIndex[]; // Empty means none, [0..6] = everyday
  isStudyWindow: boolean;
  notes?: string;
  displayOrder: number;
}

export interface Subject {
  id: string;
  name: string;
  bengaliName: string;
  icon: string; // Lucide icon key
  accentKey: string; // Palette token key
  accentHex: string;
  accentSoftHex: string;
  displayOrder: number;
  createdAt: string;
}

export interface Chapter {
  id: string;
  subjectId: string;
  chapterNumber: string;
  title: string;
  bengaliTitle: string;
  chapterType: string; // e.g., Theory, Prose, Poetry, Grammar, Practical, General
  priority: Priority;
  status: ChapterStatus;
  estimatedMinutes: number;
  actualMinutes: number;
  deadline: string; // YYYY-MM-DD or empty
  notes: string;
  sourcePage: string;
  displayOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface PlannedSession {
  id: string;
  date: string; // YYYY-MM-DD
  startMinutes: number;
  endMinutes: number;
  expectedMinutes: number;
  subjectId: string;
  chapterIds: string[]; // Ordered list of chapter IDs
  category: 'independent_study' | 'model_test' | 'online_class' | 'teacher_session';
  priority: Priority;
  status: SessionStatus;
  notes: string;
  routineActivityId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface WeeklyTemplate {
  id: string;
  name: string;
  description: string;
  items: Array<{
    dayOfWeek: WeekdayIndex;
    startMinutes: number;
    endMinutes: number;
    expectedMinutes: number;
    subjectId: string;
    chapterIds: string[];
    category: 'independent_study' | 'model_test' | 'online_class' | 'teacher_session';
    priority: Priority;
    notes: string;
  }>;
  createdAt: string;
  updatedAt: string;
}

export interface FocusSessionRecord {
  id: string;
  date: string; // YYYY-MM-DD
  startedAt: string; // ISO timestamp
  endedAt: string;   // ISO timestamp
  startMinutes: number; // local start minutes since midnight
  endMinutes: number;   // local end minutes since midnight
  focusedSeconds: number; // actual focused seconds (excludes pause & breaks)
  subjectId: string | null;
  chapterId: string | null;
  plannedSessionId: string | null;
  category: 'independent_study' | 'model_test' | 'online_class' | 'teacher_session';
  timerMode: TimerMode;
  status: 'completed' | 'partial';
  notes?: string;
}

export interface UserSettings {
  id: 'default';
  displayName: string;
  weekStartsOn: WeekdayIndex; // Default 6 (Saturday)
  timeFormat: TimeFormatPreference; // Default '12h'
  pomodoroFocusMinutes: number; // 25
  pomodoroShortBreakMinutes: number; // 5
  pomodoroLongBreakMinutes: number; // 15
  pomodoroCyclesBeforeLongBreak: number; // 4
  countdownDefaultMinutes: number; // 45
  notificationsEnabled: boolean;
  animationsEnabled: boolean;
  reducedMotion: boolean;
  theme: ThemePreference;
  fontSize: FontSizePreference;
  activeRoutineTemplateId: RoutineTemplateId;
}

export interface ActiveTimerState {
  mode: TimerMode;
  phase: 'focus' | 'short_break' | 'long_break';
  isRunning: boolean;
  isPaused: boolean;
  startedAtIso: string | null; // When the overall focus session started
  segmentStartedAtMs: number | null; // Date.now() when current unpaused segment started
  accumulatedFocusMs: number; // Total focus ms accumulated BEFORE current running segment
  accumulatedPhaseMs: number; // Total ms in current phase BEFORE current running segment
  targetDurationMs: number; // For pomodoro / countdown
  pomodoroCycle: number; // 1..N
  subjectId: string | null;
  chapterId: string | null;
  plannedSessionId: string | null;
  category: 'independent_study' | 'model_test' | 'online_class' | 'teacher_session';
  focusMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  countdownMinutes: number;
}

export interface StudyNestBackup {
  app: 'StudyNest';
  schemaVersion: number;
  exportedAt: string;
  data: {
    routineTemplates: RoutineTemplate[];
    routineActivities: RoutineActivity[];
    subjects: Subject[];
    chapters: Chapter[];
    plannedSessions: PlannedSession[];
    weeklyTemplates: WeeklyTemplate[];
    focusRecords: FocusSessionRecord[];
    settings: UserSettings[];
  };
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  title: string;
  description?: string;
}
