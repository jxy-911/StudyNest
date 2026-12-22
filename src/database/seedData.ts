import type {
  RoutineActivity,
  RoutineTemplate,
  Subject,
  UserSettings,
  WeekdayIndex,
} from '../types/models';

const ALL_DAYS: WeekdayIndex[] = [0, 1, 2, 3, 4, 5, 6];
const TEACHER_DAY_INDICES: WeekdayIndex[] = [6, 1, 2]; // Saturday, Monday, Tuesday
const REGULAR_DAY_INDICES: WeekdayIndex[] = [0, 3, 4, 5]; // Sunday, Wednesday, Thursday, Friday

export const DEFAULT_SETTINGS: UserSettings = {
  id: 'default',
  displayName: 'Student',
  weekStartsOn: 6, // Saturday
  timeFormat: '12h', // Always default to 12-hour AM/PM
  pomodoroFocusMinutes: 25,
  pomodoroShortBreakMinutes: 5,
  pomodoroLongBreakMinutes: 15,
  pomodoroCyclesBeforeLongBreak: 4,
  countdownDefaultMinutes: 45,
  notificationsEnabled: false,
  animationsEnabled: true,
  reducedMotion: false,
  theme: 'light',
  fontSize: 'default',
  activeRoutineTemplateId: 'regular_school_day',
};

export function createDefaultRoutineTemplates(): RoutineTemplate[] {
  const now = new Date().toISOString();
  return [
    {
      id: 'regular_school_day',
      name: 'Regular School Day',
      description: 'Your permanent 24-hour routine with Saturday, Monday & Tuesday teacher-day evenings.',
      isDefault: true,
      isActive: true,
      createdAt: now,
    },
    {
      id: 'holiday',
      name: 'Holiday',
      description: 'Open flexible schedule for holidays and exam preparation leaves.',
      isDefault: false,
      isActive: false,
      createdAt: now,
    },
    {
      id: 'weekend',
      name: 'Weekend',
      description: 'Lighter revision timetable with extra rest and personal time.',
      isDefault: false,
      isActive: false,
      createdAt: now,
    },
  ];
}

export function createDefaultRoutineActivities(): RoutineActivity[] {
  return [
    // === REGULAR SCHOOL DAY (PRELOADED PERMANENT 24-HOUR ROUTINE) ===
    {
      id: 'rsd-sleep-night',
      templateId: 'regular_school_day',
      title: 'Sleep',
      category: 'sleep',
      startMinutes: 0,      // 12:00 AM
      endMinutes: 360,      // 6:00 AM
      daysOfWeek: [...ALL_DAYS],
      isStudyWindow: false,
      notes: 'Night sleep (6 hours)',
      displayOrder: 1,
    },
    {
      id: 'rsd-study-1',
      templateId: 'regular_school_day',
      title: 'Study Session 1',
      category: 'independent_study',
      startMinutes: 360,    // 6:00 AM
      endMinutes: 540,      // 9:00 AM
      daysOfWeek: [...ALL_DAYS],
      isStudyWindow: true,
      notes: 'Morning deep focus window (3 hours)',
      displayOrder: 2,
    },
    {
      id: 'rsd-breakfast',
      templateId: 'regular_school_day',
      title: 'Breakfast',
      category: 'meal',
      startMinutes: 540,    // 9:00 AM
      endMinutes: 570,      // 9:30 AM
      daysOfWeek: [...ALL_DAYS],
      isStudyWindow: false,
      notes: 'Breakfast break (30 minutes)',
      displayOrder: 3,
    },
    {
      id: 'rsd-study-2',
      templateId: 'regular_school_day',
      title: 'Study Session 2',
      category: 'independent_study',
      startMinutes: 570,    // 9:30 AM
      endMinutes: 750,      // 12:30 PM
      daysOfWeek: [...ALL_DAYS],
      isStudyWindow: true,
      notes: 'Late morning study window (3 hours)',
      displayOrder: 4,
    },
    {
      id: 'rsd-lunch-prayer',
      templateId: 'regular_school_day',
      title: 'Lunch / Shower / Prayer',
      category: 'meal',
      startMinutes: 750,    // 12:30 PM
      endMinutes: 870,      // 2:30 PM
      daysOfWeek: [...ALL_DAYS],
      isStudyWindow: false,
      notes: 'Midday meal, shower, and prayer (2 hours)',
      displayOrder: 5,
    },
    {
      id: 'rsd-rest',
      templateId: 'regular_school_day',
      title: 'Sleep / Rest',
      category: 'sleep',
      startMinutes: 870,    // 2:30 PM
      endMinutes: 1020,     // 5:00 PM
      daysOfWeek: [...ALL_DAYS],
      isStudyWindow: false,
      notes: 'Afternoon rest (2.5 hours)',
      displayOrder: 6,
    },
    {
      id: 'rsd-prayer-snacks',
      templateId: 'regular_school_day',
      title: 'Prayer / Snacks',
      category: 'break',
      startMinutes: 1020,   // 5:00 PM
      endMinutes: 1080,     // 6:00 PM
      daysOfWeek: [...ALL_DAYS],
      isStudyWindow: false,
      notes: 'Refreshment and prayer (1 hour)',
      displayOrder: 7,
    },
    {
      id: 'rsd-model-test',
      templateId: 'regular_school_day',
      title: 'Model Test',
      category: 'model_test',
      startMinutes: 1080,   // 6:00 PM
      endMinutes: 1140,     // 7:00 PM
      daysOfWeek: [...ALL_DAYS],
      isStudyWindow: true,
      notes: 'Daily timed model test (1 hour)',
      displayOrder: 8,
    },

    // TYPE 1: TEACHER DAYS (Saturday, Monday, Tuesday)
    {
      id: 'rsd-td-trans-1',
      templateId: 'regular_school_day',
      title: 'Free / Transition',
      category: 'free',
      startMinutes: 1140,   // 7:00 PM
      endMinutes: 1170,     // 7:30 PM
      daysOfWeek: [...TEACHER_DAY_INDICES],
      isStudyWindow: false,
      notes: 'Preparation before teacher session',
      displayOrder: 9,
    },
    {
      id: 'rsd-td-teacher',
      templateId: 'regular_school_day',
      title: 'Teacher Session',
      category: 'teacher_session',
      startMinutes: 1170,   // 7:30 PM
      endMinutes: 1230,     // 8:30 PM
      daysOfWeek: [...TEACHER_DAY_INDICES],
      isStudyWindow: false,
      notes: 'Guided tutor session (1 hour)',
      displayOrder: 10,
    },
    {
      id: 'rsd-td-trans-2',
      templateId: 'regular_school_day',
      title: 'Free / Transition',
      category: 'free',
      startMinutes: 1230,   // 8:30 PM
      endMinutes: 1260,     // 9:00 PM
      daysOfWeek: [...TEACHER_DAY_INDICES],
      isStudyWindow: false,
      notes: 'Break before online class',
      displayOrder: 11,
    },
    {
      id: 'rsd-td-online',
      templateId: 'regular_school_day',
      title: 'Online Class',
      category: 'online_class',
      startMinutes: 1260,   // 9:00 PM
      endMinutes: 1380,     // 11:00 PM
      daysOfWeek: [...TEACHER_DAY_INDICES],
      isStudyWindow: false,
      notes: 'Scheduled online class (2 hours)',
      displayOrder: 12,
    },

    // TYPE 2: REGULAR STUDY DAYS (Sunday, Wednesday, Thursday, Friday)
    {
      id: 'rsd-reg-evening',
      templateId: 'regular_school_day',
      title: 'Flexible Evening Study',
      category: 'independent_study',
      startMinutes: 1140,   // 7:00 PM
      endMinutes: 1380,     // 11:00 PM
      daysOfWeek: [...REGULAR_DAY_INDICES],
      isStudyWindow: true,
      notes: 'Flexible 4-hour evening study block',
      displayOrder: 9,
    },

    // Night Free Time (everyday)
    {
      id: 'rsd-free-night',
      templateId: 'regular_school_day',
      title: 'Free Time',
      category: 'free',
      startMinutes: 1380,   // 11:00 PM
      endMinutes: 1440,     // 12:00 AM
      daysOfWeek: [...ALL_DAYS],
      isStudyWindow: false,
      notes: 'Wind down before sleep (1 hour)',
      displayOrder: 13,
    },

    // === HOLIDAY TEMPLATE ===
    {
      id: 'hol-sleep',
      templateId: 'holiday',
      title: 'Sleep',
      category: 'sleep',
      startMinutes: 0,
      endMinutes: 420, // 7:00 AM
      daysOfWeek: [...ALL_DAYS],
      isStudyWindow: false,
      displayOrder: 1,
    },
    {
      id: 'hol-study-1',
      templateId: 'holiday',
      title: 'Morning Revision',
      category: 'independent_study',
      startMinutes: 450, // 7:30 AM
      endMinutes: 630,   // 10:30 AM
      daysOfWeek: [...ALL_DAYS],
      isStudyWindow: true,
      displayOrder: 2,
    },
    {
      id: 'hol-meal',
      templateId: 'holiday',
      title: 'Meal & Personal Time',
      category: 'meal',
      startMinutes: 630,
      endMinutes: 840, // 2:00 PM
      daysOfWeek: [...ALL_DAYS],
      isStudyWindow: false,
      displayOrder: 3,
    },
    {
      id: 'hol-study-2',
      templateId: 'holiday',
      title: 'Afternoon Study',
      category: 'independent_study',
      startMinutes: 960, // 4:00 PM
      endMinutes: 1140,  // 7:00 PM
      daysOfWeek: [...ALL_DAYS],
      isStudyWindow: true,
      displayOrder: 4,
    },
    {
      id: 'hol-free',
      templateId: 'holiday',
      title: 'Free Time',
      category: 'free',
      startMinutes: 1140,
      endMinutes: 1440,
      daysOfWeek: [...ALL_DAYS],
      isStudyWindow: false,
      displayOrder: 5,
    },

    // === WEEKEND TEMPLATE ===
    {
      id: 'wk-sleep',
      templateId: 'weekend',
      title: 'Sleep',
      category: 'sleep',
      startMinutes: 0,
      endMinutes: 420, // 7:00 AM
      daysOfWeek: [...ALL_DAYS],
      isStudyWindow: false,
      displayOrder: 1,
    },
    {
      id: 'wk-study-1',
      templateId: 'weekend',
      title: 'Light Revision',
      category: 'independent_study',
      startMinutes: 480, // 8:00 AM
      endMinutes: 630,   // 10:30 AM
      daysOfWeek: [...ALL_DAYS],
      isStudyWindow: true,
      displayOrder: 2,
    },
    {
      id: 'wk-test',
      templateId: 'weekend',
      title: 'Weekly Model Test',
      category: 'model_test',
      startMinutes: 1080, // 6:00 PM
      endMinutes: 1140,   // 7:00 PM
      daysOfWeek: [...ALL_DAYS],
      isStudyWindow: true,
      displayOrder: 3,
    },
    {
      id: 'wk-free',
      templateId: 'weekend',
      title: 'Rest & Family Time',
      category: 'free',
      startMinutes: 1140,
      endMinutes: 1440,
      daysOfWeek: [...ALL_DAYS],
      isStudyWindow: false,
      displayOrder: 4,
    },
  ];
}

export function createDefaultSubjects(): Subject[] {
  const now = new Date().toISOString();
  return [
    {
      id: 'general-math',
      name: 'General Mathematics',
      bengaliName: 'সাধারণ গণিত',
      icon: 'Calculator',
      accentKey: 'soft-blue',
      accentHex: '#4387E8',
      accentSoftHex: '#EBF3FF',
      displayOrder: 1,
      createdAt: now,
    },
    {
      id: 'higher-math',
      name: 'Higher Mathematics',
      bengaliName: 'উচ্চতর গণিত',
      icon: 'Sigma',
      accentKey: 'indigo',
      accentHex: '#5B6BE1',
      accentSoftHex: '#EEF0FD',
      displayOrder: 2,
      createdAt: now,
    },
    {
      id: 'physics',
      name: 'Physics',
      bengaliName: 'পদার্থবিজ্ঞান',
      icon: 'Atom',
      accentKey: 'sky-blue',
      accentHex: '#2B93D1',
      accentSoftHex: '#E9F5FC',
      displayOrder: 3,
      createdAt: now,
    },
    {
      id: 'chemistry',
      name: 'Chemistry',
      bengaliName: 'রসায়ন',
      icon: 'FlaskConical',
      accentKey: 'soft-violet',
      accentHex: '#7D63CE',
      accentSoftHex: '#F2EEFB',
      displayOrder: 4,
      createdAt: now,
    },
    {
      id: 'biology',
      name: 'Biology',
      bengaliName: 'জীববিজ্ঞান',
      icon: 'Leaf',
      accentKey: 'soft-green',
      accentHex: '#4F9A75',
      accentSoftHex: '#ECF6F1',
      displayOrder: 5,
      createdAt: now,
    },
    {
      id: 'bangla-1',
      name: 'Bangla 1st Paper',
      bengaliName: 'বাংলা ১ম পত্র',
      icon: 'BookOpen',
      accentKey: 'warm-peach',
      accentHex: '#C97B55',
      accentSoftHex: '#FBF1EC',
      displayOrder: 6,
      createdAt: now,
    },
    {
      id: 'bangla-2',
      name: 'Bangla 2nd Paper',
      bengaliName: 'বাংলা ২য় পত্র',
      icon: 'PenTool',
      accentKey: 'rose',
      accentHex: '#C16278',
      accentSoftHex: '#FAEEF1',
      displayOrder: 7,
      createdAt: now,
    },
    {
      id: 'english-1',
      name: 'English 1st Paper',
      bengaliName: 'ইংরেজি ১ম পত্র',
      icon: 'BookText',
      accentKey: 'teal',
      accentHex: '#2E8E87',
      accentSoftHex: '#EBF6F5',
      displayOrder: 8,
      createdAt: now,
    },
    {
      id: 'english-2',
      name: 'English 2nd Paper',
      bengaliName: 'ইংরেজি ২য় পত্র',
      icon: 'Languages',
      accentKey: 'cyan',
      accentHex: '#2D8CA8',
      accentSoftHex: '#EAF5F9',
      displayOrder: 9,
      createdAt: now,
    },
    {
      id: 'bgs',
      name: 'Bangladesh and Global Studies',
      bengaliName: 'বাংলাদেশ ও বিশ্বপরিচয়',
      icon: 'Globe2',
      accentKey: 'muted-amber',
      accentHex: '#B8873D',
      accentSoftHex: '#FBF4E8',
      displayOrder: 10,
      createdAt: now,
    },
    {
      id: 'religion',
      name: 'Religion',
      bengaliName: 'ইসলাম ও নৈতিক শিক্ষা',
      icon: 'Sparkles',
      accentKey: 'gentle-sage',
      accentHex: '#5F8C6F',
      accentSoftHex: '#EEF5F0',
      displayOrder: 11,
      createdAt: now,
    },
    {
      id: 'ict',
      name: 'ICT',
      bengaliName: 'তথ্য ও যোগাযোগ প্রযুক্তি',
      icon: 'Cpu',
      accentKey: 'cool-blue-grey',
      accentHex: '#546E8A',
      accentSoftHex: '#EEF2F6',
      displayOrder: 12,
      createdAt: now,
    },
  ];
}
