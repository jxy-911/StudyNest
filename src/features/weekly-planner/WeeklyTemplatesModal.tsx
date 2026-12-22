import { useState } from 'react';
import { Copy, Play, Save, Trash2 } from 'lucide-react';
import { Modal } from '../../components/common/Modal';
import {
  applyWeeklyTemplateToWeek,
  clearWeekSessions,
  deleteWeeklyTemplate,
  duplicateWeekSessions,
  saveWeeklyTemplateFromWeek,
  updateWeeklyTemplate,
} from '../../database/repository';
import { useToast } from '../../contexts/ToastContext';
import { addDaysToDateKey } from '../../utils/timeUtils';
import type { WeeklyTemplate } from '../../types/models';

interface WeeklyTemplatesModalProps {
  open: boolean;
  onClose: () => void;
  weekDates: string[];
  currentWeekSessionCount: number;
  weeklyTemplates: WeeklyTemplate[];
}

export function WeeklyTemplatesModal({
  open,
  onClose,
  weekDates,
  currentWeekSessionCount,
  weeklyTemplates,
}: WeeklyTemplatesModalProps) {
  const { showToast } = useToast();
  const [name, setName] = useState('');
  const [desc, setDesc] = useState('');
  const [editingTpl, setEditingTpl] = useState<WeeklyTemplate | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  const handleSaveTemplate = async () => {
    if (!name.trim()) return;
    if (editingTpl) {
      await updateWeeklyTemplate({
        ...editingTpl,
        name: name.trim(),
        description: desc.trim(),
      });
      showToast('success', 'Template updated', name.trim());
      setEditingTpl(null);
    } else {
      await saveWeeklyTemplateFromWeek(name, desc, weekDates);
      showToast('success', 'Weekly template saved', `Saved ${currentWeekSessionCount} sessions.`);
    }
    setName('');
    setDesc('');
  };

  const handleCopyPreviousWeek = async () => {
    const prevWeek = weekDates.map((d) => addDaysToDateKey(d, -7));
    const count = await duplicateWeekSessions(prevWeek, weekDates);
    if (count === 0) {
      showToast('info', 'Previous week is empty', 'No sessions were found last week to copy.');
    } else {
      showToast(
        'success',
        'Copied previous week',
        `Added ${count} planned sessions. All copied sessions start as uncompleted.`
      );
      onClose();
    }
  };

  const handleDuplicateToNextWeek = async () => {
    const nextWeek = weekDates.map((d) => addDaysToDateKey(d, 7));
    const count = await duplicateWeekSessions(weekDates, nextWeek);
    if (count === 0) {
      showToast('info', 'Current week is empty', 'Add sessions before duplicating to next week.');
    } else {
      showToast(
        'success',
        'Duplicated to next week',
        `Copied ${count} sessions into next week as planned.`
      );
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Weekly Templates & Quick Actions"
      subtitle="Copied sessions are never automatically marked as completed."
      maxWidthClass="max-w-lg"
    >
      <div className="space-y-6">
        {/* Quick Copy / Clear Actions */}
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <button
            type="button"
            onClick={handleCopyPreviousWeek}
            className="flex h-10 items-center justify-center gap-2 rounded-xl border border-[var(--sn-border)] bg-[var(--sn-surface)] px-3 text-xs font-semibold text-[var(--sn-ink)] hover:bg-[var(--sn-surface-subtle)]"
          >
            <Copy className="h-3.5 w-3.5 text-[var(--sn-primary)]" />
            <span>Reuse previous week</span>
          </button>
          <button
            type="button"
            onClick={handleDuplicateToNextWeek}
            className="flex h-10 items-center justify-center gap-2 rounded-xl border border-[var(--sn-border)] bg-[var(--sn-surface)] px-3 text-xs font-semibold text-[var(--sn-ink)] hover:bg-[var(--sn-surface-subtle)]"
          >
            <Copy className="h-3.5 w-3.5 text-[var(--sn-primary)]" />
            <span>Duplicate to next week</span>
          </button>
        </div>

        {/* Save Current Week as Template */}
        <div className="space-y-2.5 border-t border-[var(--sn-border)] pt-4">
          <h3 className="text-sm font-semibold text-[var(--sn-ink)]">
            {editingTpl ? 'Rename template' : 'Save current week as template'}
          </h3>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Template name (e.g., Science Focus Week)"
            className="h-10 w-full rounded-xl border border-[var(--sn-border)] bg-[var(--sn-surface)] px-3 text-sm text-[var(--sn-ink)]"
          />
          <input
            type="text"
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
            placeholder="Optional description"
            className="h-10 w-full rounded-xl border border-[var(--sn-border)] bg-[var(--sn-surface)] px-3 text-sm text-[var(--sn-ink)]"
          />
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleSaveTemplate}
              disabled={!name.trim() || (!editingTpl && currentWeekSessionCount === 0)}
              className="flex h-9 items-center gap-1.5 rounded-xl bg-[var(--sn-primary)] px-4 text-xs font-semibold text-white hover:bg-[var(--sn-primary-deep)] disabled:opacity-50"
            >
              <Save className="h-3.5 w-3.5" />
              <span>{editingTpl ? 'Save Changes' : `Save Template (${currentWeekSessionCount})`}</span>
            </button>
            {editingTpl && (
              <button
                type="button"
                onClick={() => {
                  setEditingTpl(null);
                  setName('');
                  setDesc('');
                }}
                className="h-9 rounded-xl px-3 text-xs font-medium text-[var(--sn-ink-muted)] hover:text-[var(--sn-ink)]"
              >
                Cancel edit
              </button>
            )}
          </div>
        </div>

        {/* Saved Templates */}
        <div className="space-y-2.5 border-t border-[var(--sn-border)] pt-4">
          <h3 className="text-sm font-semibold text-[var(--sn-ink)]">Saved templates</h3>
          {weeklyTemplates.length === 0 ? (
            <p className="text-xs text-[var(--sn-ink-muted)]">
              No saved weekly templates yet. Schedule a week and save it above to reuse it later.
            </p>
          ) : (
            <div className="space-y-2">
              {weeklyTemplates.map((tpl) => (
                <div
                  key={tpl.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[var(--sn-border)] px-3.5 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[var(--sn-ink)] truncate">{tpl.name}</p>
                    <p className="text-xs text-[var(--sn-ink-muted)] tabular-nums">
                      {tpl.items.length} session{tpl.items.length === 1 ? '' : 's'}
                      {tpl.description ? ` · ${tpl.description}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={async () => {
                        const count = await applyWeeklyTemplateToWeek(tpl, weekDates);
                        showToast('success', 'Template applied', `Added ${count} planned sessions.`);
                        onClose();
                      }}
                      className="flex h-8 items-center gap-1 rounded-lg bg-[var(--sn-primary-soft)] px-2.5 text-xs font-semibold text-[var(--sn-primary-deep)] hover:opacity-90"
                    >
                      <Play className="h-3 w-3" />
                      <span>Apply</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingTpl(tpl);
                        setName(tpl.name);
                        setDesc(tpl.description);
                      }}
                      className="h-8 rounded-lg px-2 text-xs font-medium text-[var(--sn-ink-muted)] hover:bg-[var(--sn-surface-subtle)] hover:text-[var(--sn-ink)]"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${tpl.name}`}
                      onClick={async () => {
                        await deleteWeeklyTemplate(tpl.id);
                        showToast('info', 'Template deleted');
                      }}
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--sn-ink-muted)] hover:bg-[#FDEEEF] hover:text-[#C75C5C]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Clear Current Week */}
        <div className="border-t border-[var(--sn-border)] pt-4">
          {!confirmClear ? (
            <button
              type="button"
              disabled={currentWeekSessionCount === 0}
              onClick={() => setConfirmClear(true)}
              className="text-xs font-medium text-[#C75C5C] hover:underline disabled:opacity-40"
            >
              Clear all {currentWeekSessionCount} planned sessions in this week…
            </button>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#FDEEEF] px-3.5 py-2.5 dark:bg-[#3A2022]">
              <span className="text-xs font-medium text-[#B84A4A] dark:text-[#EB8A8A]">
                Remove all {currentWeekSessionCount} sessions from this week?
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="text-xs font-medium text-[var(--sn-ink-muted)]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const n = await clearWeekSessions(weekDates);
                    setConfirmClear(false);
                    showToast('info', 'Week cleared', `Removed ${n} sessions.`);
                    onClose();
                  }}
                  className="rounded-lg bg-[#C75C5C] px-2.5 py-1 text-xs font-semibold text-white"
                >
                  Clear Week
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}
