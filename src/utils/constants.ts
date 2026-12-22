import type { ActivityCategory, WeekdayIndex } from '../types/models';

export const DAY_NAMES: Record<WeekdayIndex, { full: string; short: string; min: string }> = {
  0: { full: 'Sunday', short: 'Sun', min: 'S' },
  1: { full: 'Monday', short: 'Mon', min: 'M' },
  2: { full: 'Tuesday', short: 'Tue', min: 'T' },
  3: { full: 'Wednesday', short: 'Wed', min: 'W' },
  4: { full: 'Thursday', short: 'Thu', min: 'T' },
  5: { full: 'Friday', short: 'Fri', min: 'F' },
  6: { full: 'Saturday', short: 'Sat', min: 'S' },
};

export const TEACHER_DAYS: WeekdayIndex[] = [6, 1, 2]; // Saturday, Monday, Tuesday
export const REGULAR_DAYS: WeekdayIndex[] = [0, 3, 4, 5]; // Sunday, Wednesday, Thursday, Friday

export interface CategoryMeta {
  label: string;
  shortLabel: string;
  isAcademic: boolean;
  bgClass: string;
  textClass: string;
  dotColor: string;
  borderClass: string;
  chartColor: string;
}

export const CATEGORY_META: Record<ActivityCategory, CategoryMeta> = {
  independent_study: {
    label: 'Independent Study',
    shortLabel: 'Study',
    isAcademic: true,
    bgClass: 'bg-[#E6F0FF] dark:bg-[#1E3254]',
    textClass: 'text-[#2867C7] dark:text-[#85B5F7]',
    dotColor: '#4387E8',
    borderClass: 'border-[#C9DDFB] dark:border-[#2C4775]',
    chartColor: '#4387E8',
  },
  model_test: {
    label: 'Model Test',
    shortLabel: 'Model Test',
    isAcademic: true,
    bgClass: 'bg-[#F0ECFF] dark:bg-[#2A244A]',
    textClass: 'text-[#5A48B8] dark:text-[#B4A7F5]',
    dotColor: '#7563CF',
    borderClass: 'border-[#DCD4FA] dark:border-[#3E356B]',
    chartColor: '#7563CF',
  },
  online_class: {
    label: 'Online Class',
    shortLabel: 'Online Class',
    isAcademic: true,
    bgClass: 'bg-[#E8F6F4] dark:bg-[#1A3533]',
    textClass: 'text-[#2C7B72] dark:text-[#7FD1C6]',
    dotColor: '#439E94',
    borderClass: 'border-[#C8E8E3] dark:border-[#284E4A]',
    chartColor: '#439E94',
  },
  teacher_session: {
    label: 'Teacher Session',
    shortLabel: 'Teacher',
    isAcademic: true,
    bgClass: 'bg-[#FDF4E7] dark:bg-[#3A2D1A]',
    textClass: 'text-[#9F6A20] dark:text-[#E6B86A]',
    dotColor: '#D6993F',
    borderClass: 'border-[#F2DFBE] dark:border-[#533F24]',
    chartColor: '#E6B86A',
  },
  sleep: {
    label: 'Sleep / Rest',
    shortLabel: 'Sleep',
    isAcademic: false,
    bgClass: 'bg-[#F1F4F9] dark:bg-[#1A2436]',
    textClass: 'text-[#5E6E85] dark:text-[#98A8C0]',
    dotColor: '#98A8C0',
    borderClass: 'border-[#E1E7F0] dark:border-[#28354C]',
    chartColor: '#A0AFC4',
  },
  meal: {
    label: 'Meal & Personal',
    shortLabel: 'Meal',
    isAcademic: false,
    bgClass: 'bg-[#F9F5EE] dark:bg-[#2F281F]',
    textClass: 'text-[#8B6F47] dark:text-[#D1B58C]',
    dotColor: '#C4A477',
    borderClass: 'border-[#ECE2D0] dark:border-[#42372A]',
    chartColor: '#C4A477',
  },
  break: {
    label: 'Prayer / Break',
    shortLabel: 'Break',
    isAcademic: false,
    bgClass: 'bg-[#EDF7F2] dark:bg-[#1B3328]',
    textClass: 'text-[#3F7E5F] dark:text-[#75B995]',
    dotColor: '#75B995',
    borderClass: 'border-[#D1EAE0] dark:border-[#2A4A3C]',
    chartColor: '#75B995',
  },
  free: {
    label: 'Free Time',
    shortLabel: 'Free',
    isAcademic: false,
    bgClass: 'bg-[#F6F8FC] dark:bg-[#172031]',
    textClass: 'text-[#73839B] dark:text-[#9AA8BE]',
    dotColor: '#B3C0D3',
    borderClass: 'border-[#E6ECF5] dark:border-[#26334A]',
    chartColor: '#B3C0D3',
  },
};

export const PRIORITY_META = {
  high: {
    label: 'High',
    textClass: 'text-[#B84A4A] dark:text-[#EB8A8A]',
    softBg: 'bg-[#FDEEEE] dark:bg-[#3A2022]',
  },
  medium: {
    label: 'Medium',
    textClass: 'text-[#9F6A20] dark:text-[#E6B86A]',
    softBg: 'bg-[#FDF4E7] dark:bg-[#3A2D1A]',
  },
  low: {
    label: 'Low',
    textClass: 'text-[#4F789E] dark:text-[#8BB6DD]',
    softBg: 'bg-[#ECF4FC] dark:bg-[#1F3145]',
  },
};

export const CHAPTER_STATUS_META = {
  not_started: {
    label: 'Not Started',
    textClass: 'text-[#6E7E95] dark:text-[#94A4BD]',
  },
  in_progress: {
    label: 'In Progress',
    textClass: 'text-[#2867C7] dark:text-[#85B5F7]',
  },
  completed: {
    label: 'Completed',
    textClass: 'text-[#3F7E5F] dark:text-[#75B995]',
  },
};

export const CHAPTER_TYPES = [
  'Theory',
  'Mathematics',
  'Practical',
  'Prose (গদ্য)',
  'Poetry (কবিতা)',
  'Supplementary (সহপাঠ)',
  'Grammar (ব্যাকরণ)',
  'Writing (নির্মিতি)',
  'Reading',
  'General',
];
