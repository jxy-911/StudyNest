import { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { Modal } from '../../components/common/Modal';
import { makeId } from '../../database/repository';
import { CHAPTER_TYPES } from '../../utils/constants';
import type { Chapter, ChapterStatus, Priority } from '../../types/models';

interface ChapterModalProps {
  open: boolean;
  onClose: () => void;
  subjectId: string;
  initialChapter: Chapter | null;
  nextOrder: number;
  onSave: (chapter: Chapter) => Promise<void>;
  onDelete?: (id: string) => Promise<void>;
}

export function ChapterModal({
  open,
  onClose,
  subjectId,
  initialChapter,
  nextOrder,
  onSave,
  onDelete,
}: ChapterModalProps) {
  const [chapterNumber, setChapterNumber] = useState('');
  const [title, setTitle] = useState('');
  const [bengaliTitle, setBengaliTitle] = useState('');
  const [chapterType, setChapterType] = useState('Theory');
  const [priority, setPriority] = useState<Priority>('medium');
  const [status, setStatus] = useState<ChapterStatus>('not_started');
  const [estimatedMinutes, setEstimatedMinutes] = useState(60);
  const [deadline, setDeadline] = useState('');
  const [sourcePage, setSourcePage] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (initialChapter) {
      setChapterNumber(initialChapter.chapterNumber);
      setTitle(initialChapter.title);
      setBengaliTitle(initialChapter.bengaliTitle);
      setChapterType(initialChapter.chapterType || 'Theory');
      setPriority(initialChapter.priority);
      setStatus(initialChapter.status);
      setEstimatedMinutes(initialChapter.estimatedMinutes || 60);
      setDeadline(initialChapter.deadline);
      setSourcePage(initialChapter.sourcePage);
      setNotes(initialChapter.notes);
    } else {
      setChapterNumber(String(nextOrder));
      setTitle('');
      setBengaliTitle('');
      setChapterType('Theory');
      setPriority('medium');
      setStatus('not_started');
      setEstimatedMinutes(60);
      setDeadline('');
      setSourcePage('');
      setNotes('');
    }
    setError(null);
  }, [open, initialChapter, nextOrder]);

  const handleSave = async () => {
    if (!title.trim()) {
      setError('Please enter a chapter title.');
      return;
    }
    if (!Number.isFinite(estimatedMinutes) || estimatedMinutes <= 0) {
      setError('Estimated study duration must be greater than 0 minutes.');
      return;
    }

    const now = new Date().toISOString();
    setSaving(true);
    try {
      await onSave({
        id: initialChapter?.id ?? makeId('ch'),
        subjectId,
        chapterNumber: chapterNumber.trim(),
        title: title.trim(),
        bengaliTitle: bengaliTitle.trim(),
        chapterType: chapterType.trim() || 'General',
        priority,
        status,
        estimatedMinutes: Math.round(estimatedMinutes),
        actualMinutes: initialChapter?.actualMinutes ?? 0,
        deadline,
        notes: notes.trim(),
        sourcePage: sourcePage.trim(),
        displayOrder: initialChapter?.displayOrder ?? nextOrder,
        createdAt: initialChapter?.createdAt ?? now,
        updatedAt: now,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initialChapter ? 'Edit Chapter' : 'Add Chapter'}
      maxWidthClass="max-w-xl"
      footer={
        <div className="flex w-full items-center justify-between gap-2">
          <div>
            {initialChapter && onDelete && (
              <button
                type="button"
                onClick={async () => {
                  await onDelete(initialChapter.id);
                  onClose();
                }}
                className="flex h-10 items-center gap-1.5 rounded-xl px-3 text-sm font-medium text-[#C75C5C] hover:bg-[#FDEEEF] dark:hover:bg-[#3A2022]"
              >
                <Trash2 className="h-4 w-4" />
                <span>Delete</span>
              </button>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="h-10 rounded-xl border border-[var(--sn-border)] px-4 text-sm font-medium text-[var(--sn-ink)]"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={handleSave}
              className="h-10 rounded-xl bg-[var(--sn-primary)] px-4 text-sm font-semibold text-white hover:bg-[var(--sn-primary-deep)] disabled:opacity-60"
            >
              {saving ? 'Saving…' : 'Save Chapter'}
            </button>
          </div>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
          <div className="space-y-1.5 sm:col-span-1">
            <label htmlFor="ch-num" className="block text-xs font-medium text-[var(--sn-ink-muted)]">
              Chapter No.
            </label>
            <input
              id="ch-num"
              type="text"
              value={chapterNumber}
              onChange={(e) => setChapterNumber(e.target.value)}
              placeholder="1"
              className="h-10 w-full rounded-xl border border-[var(--sn-border)] bg-[var(--sn-surface)] px-3 text-sm text-[var(--sn-ink)]"
            />
          </div>
          <div className="space-y-1.5 sm:col-span-3">
            <label htmlFor="ch-title" className="block text-xs font-medium text-[var(--sn-ink-muted)]">
              Chapter title
            </label>
            <input
              id="ch-title"
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                setError(null);
              }}
              placeholder="Enter verified textbook chapter title"
              className="h-10 w-full rounded-xl border border-[var(--sn-border)] bg-[var(--sn-surface)] px-3.5 text-sm text-[var(--sn-ink)]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="ch-bn" className="block text-xs font-medium text-[var(--sn-ink-muted)]">
              Bengali title (optional)
            </label>
            <input
              id="ch-bn"
              type="text"
              value={bengaliTitle}
              onChange={(e) => setBengaliTitle(e.target.value)}
              placeholder="অধ্যায়ের নাম"
              className="font-bn h-10 w-full rounded-xl border border-[var(--sn-border)] bg-[var(--sn-surface)] px-3.5 text-sm text-[var(--sn-ink)]"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="ch-type" className="block text-xs font-medium text-[var(--sn-ink-muted)]">
              Chapter type
            </label>
            <select
              id="ch-type"
              value={chapterType}
              onChange={(e) => setChapterType(e.target.value)}
              className="h-10 w-full rounded-xl border border-[var(--sn-border)] bg-[var(--sn-surface)] px-3 text-sm text-[var(--sn-ink)]"
            >
              {CHAPTER_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <label htmlFor="ch-priority" className="block text-xs font-medium text-[var(--sn-ink-muted)]">
              Priority
            </label>
            <select
              id="ch-priority"
              value={priority}
              onChange={(e) => setPriority(e.target.value as Priority)}
              className="h-10 w-full rounded-xl border border-[var(--sn-border)] bg-[var(--sn-surface)] px-3 text-sm text-[var(--sn-ink)]"
            >
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </div>
          <div className="space-y-1.5">
            <label htmlFor="ch-status" className="block text-xs font-medium text-[var(--sn-ink-muted)]">
              Status
            </label>
            <select
              id="ch-status"
              value={status}
              onChange={(e) => setStatus(e.target.value as ChapterStatus)}
              className="h-10 w-full rounded-xl border border-[var(--sn-border)] bg-[var(--sn-surface)] px-3 text-sm text-[var(--sn-ink)]"
            >
              <option value="not_started">Not Started</option>
              <option value="in_progress">In Progress</option>
              <option value="completed">Completed</option>
            </select>
          </div>
          <div className="space-y-1.5">
            <label htmlFor="ch-est" className="block text-xs font-medium text-[var(--sn-ink-muted)]">
              Est. minutes
            </label>
            <input
              id="ch-est"
              type="number"
              min={5}
              step={5}
              value={estimatedMinutes}
              onChange={(e) => setEstimatedMinutes(Number(e.target.value))}
              className="h-10 w-full rounded-xl border border-[var(--sn-border)] bg-[var(--sn-surface)] px-3 text-sm tabular-nums text-[var(--sn-ink)]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="ch-deadline" className="block text-xs font-medium text-[var(--sn-ink-muted)]">
              Deadline (optional)
            </label>
            <input
              id="ch-deadline"
              type="date"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
              className="h-10 w-full rounded-xl border border-[var(--sn-border)] bg-[var(--sn-surface)] px-3 text-sm text-[var(--sn-ink)]"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="ch-page" className="block text-xs font-medium text-[var(--sn-ink-muted)]">
              Source page (optional)
            </label>
            <input
              id="ch-page"
              type="text"
              value={sourcePage}
              onChange={(e) => setSourcePage(e.target.value)}
              placeholder="e.g., pp. 14–32"
              className="h-10 w-full rounded-xl border border-[var(--sn-border)] bg-[var(--sn-surface)] px-3 text-sm text-[var(--sn-ink)]"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="ch-notes" className="block text-xs font-medium text-[var(--sn-ink-muted)]">
            Notes (optional)
          </label>
          <textarea
            id="ch-notes"
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Key topics, formulas, or exam notes"
            className="w-full rounded-xl border border-[var(--sn-border)] bg-[var(--sn-surface)] px-3.5 py-2.5 text-sm text-[var(--sn-ink)]"
          />
        </div>

        {error && (
          <p className="rounded-xl bg-[#FDEEEF] px-3.5 py-2.5 text-xs font-medium text-[#B84A4A] dark:bg-[#3A2022] dark:text-[#EB8A8A]">
            {error}
          </p>
        )}
      </div>
    </Modal>
  );
}
