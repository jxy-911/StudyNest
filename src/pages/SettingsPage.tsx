import { useState, type ChangeEvent } from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  Database,
  Download,
  FileUp,
  RotateCcw,
} from 'lucide-react';
import {
  exportFullBackup,
  resetAllApplicationData,
  restoreFullBackup,
  restoreMissingDefaultChapters,
  updateSettings,
} from '../database/repository';
import { useToast } from '../contexts/ToastContext';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { Modal } from '../components/common/Modal';
import { PWAInstallButton } from '../components/common/PWAInstallButton';
import { DAY_NAMES } from '../utils/constants';
import {
  arrayToCsv,
  triggerFileDownload,
  validateBackupPayload,
} from '../utils/importExportUtils';
import { formatMinutesToTime, toLocalDateKey } from '../utils/timeUtils';
import type {
  Chapter,
  FocusSessionRecord,
  FontSizePreference,
  PlannedSession,
  StudyNestBackup,
  Subject,
  ThemePreference,
  UserSettings,
  WeekdayIndex,
} from '../types/models';

interface SettingsPageProps {
  settings: UserSettings;
  subjects: Subject[];
  chapters: Chapter[];
  plannedSessions: PlannedSession[];
  focusRecords: FocusSessionRecord[];
}

export function SettingsPage({
  settings,
  subjects,
  chapters,
  plannedSessions,
  focusRecords,
}: SettingsPageProps) {
  const { showToast } = useToast();
  const [nameInput, setNameInput] = useState(settings.displayName);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [pendingRestore, setPendingRestore] = useState<{
    backup: StudyNestBackup;
    summary: {
      subjects: number;
      chapters: number;
      plannedSessions: number;
      focusRecords: number;
      routineActivities: number;
    };
  } | null>(null);
  const [restoreMode, setRestoreMode] = useState<'merge' | 'replace'>('merge');

  const handleSaveName = async () => {
    await updateSettings({ displayName: nameInput.trim() || 'Student' });
    showToast('success', 'Display name saved');
  };

  const handleExportJson = async () => {
    const backup = await exportFullBackup();
    const dateKey = toLocalDateKey(new Date());
    triggerFileDownload(
      `studynest-backup-${dateKey}.json`,
      JSON.stringify(backup, null, 2),
      'application/json'
    );
    showToast('success', 'JSON backup downloaded', `Saved full backup for ${dateKey}.`);
  };

  const handleExportChaptersCsv = () => {
    const subjMap = new Map(subjects.map((s) => [s.id, s.name]));
    const csv = arrayToCsv(
      ['subject', 'chapterNumber', 'title', 'bengaliTitle', 'chapterType', 'priority', 'status', 'estimatedMinutes', 'actualMinutes', 'deadline', 'sourcePage', 'notes'],
      chapters.map((c) => [
        subjMap.get(c.subjectId) ?? c.subjectId,
        c.chapterNumber,
        c.title,
        c.bengaliTitle,
        c.chapterType,
        c.priority,
        c.status,
        c.estimatedMinutes,
        c.actualMinutes,
        c.deadline,
        c.sourcePage,
        c.notes,
      ])
    );
    triggerFileDownload(`studynest-chapters-${toLocalDateKey(new Date())}.csv`, csv, 'text/csv');
    showToast('success', 'Chapters CSV exported');
  };

  const handleExportFocusCsv = () => {
    const subjMap = new Map(subjects.map((s) => [s.id, s.name]));
    const chMap = new Map(chapters.map((c) => [c.id, c.title]));
    const csv = arrayToCsv(
      ['date', 'startTime', 'endTime', 'focusedMinutes', 'subject', 'chapter', 'category', 'timerMode', 'status'],
      focusRecords.map((r) => [
        r.date,
        formatMinutesToTime(r.startMinutes, '12h'),
        formatMinutesToTime(r.endMinutes, '12h'),
        Math.round(r.focusedSeconds / 60),
        r.subjectId ? subjMap.get(r.subjectId) ?? '' : '',
        r.chapterId ? chMap.get(r.chapterId) ?? '' : '',
        r.category,
        r.timerMode,
        r.status,
      ])
    );
    triggerFileDownload(`studynest-focus-log-${toLocalDateKey(new Date())}.csv`, csv, 'text/csv');
    showToast('success', 'Focus log CSV exported');
  };

  const handleExportPlannerCsv = () => {
    const subjMap = new Map(subjects.map((s) => [s.id, s.name]));
    const chMap = new Map(chapters.map((c) => [c.id, c.title]));
    const csv = arrayToCsv(
      ['date', 'startTime', 'endTime', 'expectedMinutes', 'subject', 'chapters', 'category', 'priority', 'status', 'notes'],
      plannedSessions.map((s) => [
        s.date,
        formatMinutesToTime(s.startMinutes, '12h'),
        formatMinutesToTime(s.endMinutes, '12h'),
        s.expectedMinutes,
        subjMap.get(s.subjectId) ?? '',
        s.chapterIds.map((id) => chMap.get(id) ?? id).join(' | '),
        s.category,
        s.priority,
        s.status,
        s.notes,
      ])
    );
    triggerFileDownload(`studynest-weekly-plan-${toLocalDateKey(new Date())}.csv`, csv, 'text/csv');
    showToast('success', 'Weekly plan CSV exported');
  };

  const handleImportBackupFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const res = validateBackupPayload(parsed);
      if (!res.valid || !res.backup || !res.summary) {
        showToast('error', 'Invalid backup file', res.error);
      } else {
        setRestoreMode('merge');
        setPendingRestore({ backup: res.backup, summary: res.summary });
      }
    } catch {
      showToast('error', 'Could not parse JSON backup');
    }
    e.target.value = '';
  };

  const handleToggleNotifications = async (enabled: boolean) => {
    if (enabled && typeof Notification !== 'undefined' && Notification.permission === 'default') {
      await Notification.requestPermission();
    }
    await updateSettings({ notificationsEnabled: enabled });
    showToast('info', enabled ? 'Timer notifications enabled' : 'Timer notifications muted');
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="space-y-6 max-w-3xl"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--sn-ink)]">
            Settings
          </h1>
          <p className="mt-1 text-sm text-[var(--sn-ink-muted)]">
            Personalize your workspace, timer defaults, and local data backups.
          </p>
        </div>
        <PWAInstallButton />
      </div>

      {/* Local Storage Warning */}
      <div className="flex items-start gap-3 rounded-2xl border border-[#E6B86A] bg-[#FDF5E6] px-4 py-3.5 text-xs text-[#8C6119] dark:bg-[#362B1A] dark:text-[#E6B86A] dark:border-[#5C4624]">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
        <p className="leading-relaxed">
          All StudyNest records are stored locally in this browser (IndexedDB) and do <strong>not</strong> automatically sync between devices. Export a JSON backup regularly to keep your academic history safe.
        </p>
      </div>

      {/* Profile & Schedule Preferences */}
      <section className="card-surface rounded-[22px] p-5 sm:p-6 space-y-5">
        <h2 className="text-base font-bold text-[var(--sn-ink)]">Profile &amp; Schedule</h2>

        <div className="space-y-1.5">
          <label htmlFor="set-name" className="block text-xs font-medium text-[var(--sn-ink-muted)]">
            Display name
          </label>
          <div className="flex items-center gap-2">
            <input
              id="set-name"
              type="text"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              className="h-10 flex-1 rounded-xl border border-[var(--sn-border)] bg-[var(--sn-surface)] px-3.5 text-sm text-[var(--sn-ink)]"
            />
            <button
              type="button"
              onClick={handleSaveName}
              className="h-10 rounded-xl bg-[var(--sn-primary)] px-4 text-xs font-semibold text-white hover:bg-[var(--sn-primary-deep)]"
            >
              Save
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="set-weekstart" className="block text-xs font-medium text-[var(--sn-ink-muted)]">
              Week starts on
            </label>
            <select
              id="set-weekstart"
              value={settings.weekStartsOn}
              onChange={async (e) => {
                await updateSettings({ weekStartsOn: Number(e.target.value) as WeekdayIndex });
                showToast('success', 'Week starting day updated');
              }}
              className="h-10 w-full rounded-xl border border-[var(--sn-border)] bg-[var(--sn-surface)] px-3 text-sm text-[var(--sn-ink)]"
            >
              {([6, 0, 1, 2, 3, 4, 5] as WeekdayIndex[]).map((d) => (
                <option key={d} value={d}>
                  {DAY_NAMES[d].full}
                  {d === 6 ? ' (Default)' : ''}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="set-timefmt" className="block text-xs font-medium text-[var(--sn-ink-muted)]">
              Time format
            </label>
            <select
              id="set-timefmt"
              value={settings.timeFormat}
              onChange={async (e) => {
                await updateSettings({ timeFormat: e.target.value as '12h' | '24h' });
                showToast('info', 'Time display preference updated');
              }}
              className="h-10 w-full rounded-xl border border-[var(--sn-border)] bg-[var(--sn-surface)] px-3 text-sm text-[var(--sn-ink)]"
            >
              <option value="12h">12-hour (AM / PM) — Preferred</option>
              <option value="24h">24-hour clock</option>
            </select>
          </div>
        </div>
      </section>

      {/* Timer & Appearance */}
      <section className="card-surface rounded-[22px] p-5 sm:p-6 space-y-5">
        <h2 className="text-base font-bold text-[var(--sn-ink)]">Timer &amp; Appearance</h2>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <NumberSetting
            label="Pomodoro focus (m)"
            value={settings.pomodoroFocusMinutes}
            onSave={(v) => updateSettings({ pomodoroFocusMinutes: v })}
          />
          <NumberSetting
            label="Short break (m)"
            value={settings.pomodoroShortBreakMinutes}
            onSave={(v) => updateSettings({ pomodoroShortBreakMinutes: v })}
          />
          <NumberSetting
            label="Long break (m)"
            value={settings.pomodoroLongBreakMinutes}
            onSave={(v) => updateSettings({ pomodoroLongBreakMinutes: v })}
          />
          <NumberSetting
            label="Countdown default (m)"
            value={settings.countdownDefaultMinutes}
            onSave={(v) => updateSettings({ countdownDefaultMinutes: v })}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="set-theme" className="block text-xs font-medium text-[var(--sn-ink-muted)]">
              Theme
            </label>
            <select
              id="set-theme"
              value={settings.theme}
              onChange={(e) => updateSettings({ theme: e.target.value as ThemePreference })}
              className="h-10 w-full rounded-xl border border-[var(--sn-border)] bg-[var(--sn-surface)] px-3 text-sm text-[var(--sn-ink)]"
            >
              <option value="light">Milk White &amp; Blue (Light)</option>
              <option value="dark">Deep Slate Blue (Dark)</option>
              <option value="system">Follow system</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="set-font" className="block text-xs font-medium text-[var(--sn-ink-muted)]">
              Text size
            </label>
            <select
              id="set-font"
              value={settings.fontSize}
              onChange={(e) => updateSettings({ fontSize: e.target.value as FontSizePreference })}
              className="h-10 w-full rounded-xl border border-[var(--sn-border)] bg-[var(--sn-surface)] px-3 text-sm text-[var(--sn-ink)]"
            >
              <option value="compact">Compact</option>
              <option value="default">Default</option>
              <option value="comfortable">Comfortable</option>
            </select>
          </div>
        </div>

        <div className="space-y-3 pt-1">
          <ToggleRow
            label="Browser timer notifications"
            description="Notify when Pomodoro focus or break cycles finish (while tab is open)."
            checked={settings.notificationsEnabled}
            onChange={handleToggleNotifications}
          />
          <ToggleRow
            label="Smooth interface animations"
            description="Subtle transitions across pages, tabs, and modals."
            checked={settings.animationsEnabled}
            onChange={(v) => updateSettings({ animationsEnabled: v })}
          />
          <ToggleRow
            label="Reduced motion"
            description="Minimize movement across the entire interface."
            checked={settings.reducedMotion}
            onChange={(v) => updateSettings({ reducedMotion: v })}
          />
        </div>
      </section>

      {/* Data Backup & Export */}
      <section className="card-surface rounded-[22px] p-5 sm:p-6 space-y-5">
        <div className="flex items-center gap-2">
          <Database className="h-4 w-4 text-[var(--sn-primary)]" />
          <h2 className="text-base font-bold text-[var(--sn-ink)]">Backup &amp; Data Export</h2>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={handleExportJson}
            className="flex h-10 items-center gap-2 rounded-xl bg-[var(--sn-primary)] px-4 text-xs font-semibold text-white hover:bg-[var(--sn-primary-deep)]"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export Full JSON Backup</span>
          </button>

          <label className="flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-[var(--sn-border)] bg-[var(--sn-surface)] px-4 text-xs font-semibold text-[var(--sn-ink)] hover:bg-[var(--sn-surface-subtle)]">
            <FileUp className="h-3.5 w-3.5 text-[var(--sn-primary)]" />
            <span>Import JSON Backup</span>
            <input
              type="file"
              accept=".json,application/json"
              onChange={handleImportBackupFile}
              className="hidden"
            />
          </label>
        </div>

        <div className="border-t border-[var(--sn-border)] pt-4 space-y-2">
          <p className="text-xs font-medium text-[var(--sn-ink-muted)]">Export CSV spreadsheets</p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleExportChaptersCsv}
              className="h-9 rounded-xl border border-[var(--sn-border)] px-3 text-xs font-medium text-[var(--sn-ink)] hover:bg-[var(--sn-surface-subtle)]"
            >
              Chapters CSV ({chapters.length})
            </button>
            <button
              type="button"
              onClick={handleExportPlannerCsv}
              className="h-9 rounded-xl border border-[var(--sn-border)] px-3 text-xs font-medium text-[var(--sn-ink)] hover:bg-[var(--sn-surface-subtle)]"
            >
              Weekly Plan CSV ({plannedSessions.length})
            </button>
            <button
              type="button"
              onClick={handleExportFocusCsv}
              className="h-9 rounded-xl border border-[var(--sn-border)] px-3 text-xs font-medium text-[var(--sn-ink)] hover:bg-[var(--sn-surface-subtle)]"
            >
              Focus Log CSV ({focusRecords.length})
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2.5 border-t border-[var(--sn-border)] pt-4">
          <button
            type="button"
            onClick={async () => {
              const added = await restoreMissingDefaultChapters();
              showToast(
                added > 0 ? 'success' : 'info',
                added > 0 ? 'Syllabus chapters restored' : 'All syllabus chapters present',
                added > 0
                  ? `Added ${added} missing chapter${added === 1 ? '' : 's'} without modifying existing data.`
                  : 'Your database already includes all default Bengali curriculum chapters.'
              );
            }}
            className="flex h-10 items-center gap-2 rounded-xl border border-[var(--sn-border)] bg-[var(--sn-surface)] px-4 text-xs font-semibold text-[var(--sn-ink)] hover:bg-[var(--sn-surface-subtle)]"
          >
            <RotateCcw className="h-3.5 w-3.5 text-[var(--sn-primary)]" />
            <span>Restore missing syllabus chapters</span>
          </button>

          <button
            type="button"
            onClick={() => setResetConfirmOpen(true)}
            className="flex h-10 items-center gap-2 rounded-xl border border-[#E6B8B8] bg-[#FDEEEF] px-4 text-xs font-semibold text-[#B84A4A] hover:opacity-90 dark:border-[#5E2E32] dark:bg-[#3A2022] dark:text-[#EB8A8A]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset all application data</span>
          </button>
        </div>
      </section>

      {/* Restore Preview Modal */}
      <Modal
        open={Boolean(pendingRestore)}
        onClose={() => setPendingRestore(null)}
        title="Preview Backup Restoration"
        maxWidthClass="max-w-md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setPendingRestore(null)}
              className="h-10 rounded-xl border border-[var(--sn-border)] px-4 text-sm font-medium text-[var(--sn-ink)]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={async () => {
                if (!pendingRestore) return;
                await restoreFullBackup(pendingRestore.backup, restoreMode);
                setPendingRestore(null);
                showToast('success', 'Backup restored', `Data ${restoreMode === 'replace' ? 'replaced' : 'merged'} cleanly.`);
              }}
              className="h-10 rounded-xl bg-[var(--sn-primary)] px-4 text-sm font-semibold text-white"
            >
              Restore Backup
            </button>
          </>
        }
      >
        {pendingRestore && (
          <div className="space-y-4 text-xs text-[var(--sn-ink-muted)]">
            <p className="tabular-nums">
              Backup contains: <strong className="text-[var(--sn-ink)]">{pendingRestore.summary.subjects}</strong> subjects,{' '}
              <strong className="text-[var(--sn-ink)]">{pendingRestore.summary.chapters}</strong> chapters,{' '}
              <strong className="text-[var(--sn-ink)]">{pendingRestore.summary.routineActivities}</strong> routine blocks,{' '}
              <strong className="text-[var(--sn-ink)]">{pendingRestore.summary.plannedSessions}</strong> planned sessions, and{' '}
              <strong className="text-[var(--sn-ink)]">{pendingRestore.summary.focusRecords}</strong> focus logs.
            </p>
            <div className="space-y-2">
              <label className="flex items-start gap-2.5 cursor-pointer text-[var(--sn-ink)]">
                <input
                  type="radio"
                  checked={restoreMode === 'merge'}
                  onChange={() => setRestoreMode('merge')}
                  className="mt-0.5 accent-[var(--sn-primary)]"
                />
                <span>
                  <strong className="block">Merge (safer)</strong>
                  <span className="text-[var(--sn-ink-muted)]">Updates matching IDs and keeps existing records not in the backup.</span>
                </span>
              </label>
              <label className="flex items-start gap-2.5 cursor-pointer text-[var(--sn-ink)]">
                <input
                  type="radio"
                  checked={restoreMode === 'replace'}
                  onChange={() => setRestoreMode('replace')}
                  className="mt-0.5 accent-[#C75C5C]"
                />
                <span>
                  <strong className="block">Replace all local data</strong>
                  <span className="text-[var(--sn-ink-muted)]">Clears current records first, then restores only what is in the backup.</span>
                </span>
              </label>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={resetConfirmOpen}
        onClose={() => setResetConfirmOpen(false)}
        title="Reset All StudyNest Data?"
        description="This permanently deletes your chapters, weekly plans, templates, and focus logs, and restores the original 12 subjects and permanent 24-hour routine. Consider exporting a JSON backup first."
        confirmLabel="Erase & Reset"
        destructive
        onConfirm={async () => {
          await resetAllApplicationData();
          showToast('success', 'Application reset to defaults');
        }}
      />
    </motion.div>
  );
}

function NumberSetting({
  label,
  value,
  onSave,
}: {
  label: string;
  value: number;
  onSave: (val: number) => void;
}) {
  return (
    <div className="space-y-1.5">
      <label className="block text-[11px] font-medium text-[var(--sn-ink-muted)]">{label}</label>
      <input
        type="number"
        min={1}
        max={180}
        value={value}
        onChange={(e) => {
          const n = Math.max(1, Math.min(180, Math.round(Number(e.target.value) || 1)));
          onSave(n);
        }}
        className="h-10 w-full rounded-xl border border-[var(--sn-border)] bg-[var(--sn-surface)] px-3 text-sm tabular-nums text-[var(--sn-ink)]"
      />
    </div>
  );
}

function ToggleRow({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <label className="flex items-start justify-between gap-4 cursor-pointer">
      <div>
        <p className="text-sm font-medium text-[var(--sn-ink)]">{label}</p>
        <p className="text-xs text-[var(--sn-ink-muted)]">{description}</p>
      </div>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-1 h-4 w-4 shrink-0 rounded accent-[var(--sn-primary)]"
      />
    </label>
  );
}
