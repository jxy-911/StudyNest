import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  BookOpen,
  CheckCircle2,
  Circle,
  Copy,
  Edit3,
  FileUp,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  deleteChapter,
  deleteSubjectCascade,
  makeId,
  reorderChapters,
  saveChapter,
  saveSubject,
} from '../database/repository';
import { useToast } from '../contexts/ToastContext';
import { SubjectIcon } from '../components/common/SubjectIcon';
import { SubjectModal } from '../features/subjects/SubjectModal';
import { ChapterModal } from '../features/chapters/ChapterModal';
import { ChapterImportModal } from '../features/chapters/ChapterImportModal';
import { CHAPTER_STATUS_META, PRIORITY_META } from '../utils/constants';
import { formatDurationMinutes, formatShortDate } from '../utils/timeUtils';
import type {
  Chapter,
  ChapterStatus,
  FocusSessionRecord,
  Priority,
  Subject,
} from '../types/models';

interface SubjectDetailPageProps {
  subjects: Subject[];
  chapters: Chapter[];
  focusRecords: FocusSessionRecord[];
}

export function SubjectDetailPage({
  subjects,
  chapters,
  focusRecords,
}: SubjectDetailPageProps) {
  const { subjectId } = useParams<{ subjectId: string }>();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const subject = subjects.find((s) => s.id === subjectId);
  const [statusFilter, setStatusFilter] = useState<ChapterStatus | 'all'>('all');
  const [priorityFilter, setPriorityFilter] = useState<Priority | 'all'>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [chapterModalOpen, setChapterModalOpen] = useState(false);
  const [editingChapter, setEditingChapter] = useState<Chapter | null>(null);
  const [subjectModalOpen, setSubjectModalOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);

  const subjectChapters = useMemo(
    () =>
      chapters
        .filter((c) => c.subjectId === subjectId)
        .sort((a, b) => a.displayOrder - b.displayOrder),
    [chapters, subjectId]
  );

  const chapterSections = useMemo(() => {
    const order: string[] = [];
    const counts = new Map<string, { total: number; done: number }>();
    for (const ch of subjectChapters) {
      const key = ch.chapterType || 'General';
      if (!counts.has(key)) {
        order.push(key);
        counts.set(key, { total: 0, done: 0 });
      }
      const stat = counts.get(key)!;
      stat.total += 1;
      if (ch.status === 'completed') stat.done += 1;
    }
    return order.map((type) => ({ type, ...counts.get(type)! }));
  }, [subjectChapters]);

  const filteredChapters = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return subjectChapters.filter((c) => {
      if (statusFilter !== 'all' && c.status !== statusFilter) return false;
      if (priorityFilter !== 'all' && c.priority !== priorityFilter) return false;
      if (typeFilter !== 'all' && (c.chapterType || 'General') !== typeFilter) return false;
      if (q) {
        const hay = `${c.chapterNumber} ${c.title} ${c.bengaliTitle} ${c.chapterType} ${c.notes}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [subjectChapters, statusFilter, priorityFilter, typeFilter, searchQuery]);

  const groupedChapters = useMemo(() => {
    if (chapterSections.length < 2 || typeFilter !== 'all') {
      return [{ label: null as string | null, total: 0, done: 0, items: filteredChapters }];
    }
    const groups: Array<{ label: string; total: number; done: number; items: Chapter[] }> = [];
    const map = new Map<string, Chapter[]>();
    for (const ch of filteredChapters) {
      const key = ch.chapterType || 'General';
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(ch);
    }
    for (const sec of chapterSections) {
      const items = map.get(sec.type);
      if (items && items.length > 0) {
        groups.push({ label: sec.type, total: sec.total, done: sec.done, items });
      }
    }
    return groups;
  }, [filteredChapters, chapterSections, typeFilter]);

  if (!subject) {
    return (
      <div className="card-surface rounded-[22px] p-10 text-center">
        <p className="text-base font-bold text-[var(--sn-ink)]">Subject not found</p>
        <button
          type="button"
          onClick={() => navigate('/subjects')}
          className="mt-4 h-10 rounded-xl bg-[var(--sn-primary)] px-4 text-sm font-semibold text-white"
        >
          Back to Subjects
        </button>
      </div>
    );
  }

  const completedCount = subjectChapters.filter((c) => c.status === 'completed').length;
  const pct =
    subjectChapters.length > 0
      ? Math.round((completedCount / subjectChapters.length) * 100)
      : 0;
  const actualFocusedMins = Math.round(
    focusRecords
      .filter((r) => r.subjectId === subject.id)
      .reduce((sum, r) => sum + r.focusedSeconds, 0) / 60
  );
  const remainingEstMins = subjectChapters
    .filter((c) => c.status !== 'completed')
    .reduce((sum, c) => sum + c.estimatedMinutes, 0);

  const cycleStatus = async (ch: Chapter) => {
    const next: ChapterStatus =
      ch.status === 'not_started'
        ? 'in_progress'
        : ch.status === 'in_progress'
          ? 'completed'
          : 'not_started';
    await saveChapter({ ...ch, status: next });
    showToast('success', 'Chapter status updated', `${ch.title} → ${CHAPTER_STATUS_META[next].label}`);
  };

  const duplicateChapter = async (ch: Chapter) => {
    const now = new Date().toISOString();
    await saveChapter({
      ...ch,
      id: makeId('ch'),
      title: `${ch.title} (Copy)`,
      status: 'not_started',
      actualMinutes: 0,
      displayOrder: subjectChapters.length + 1,
      createdAt: now,
      updatedAt: now,
    });
    showToast('success', 'Chapter duplicated');
  };

  const moveChapter = async (chId: string, dir: -1 | 1) => {
    const idx = subjectChapters.findIndex((c) => c.id === chId);
    const target = idx + dir;
    if (idx < 0 || target < 0 || target >= subjectChapters.length) return;
    const ids = subjectChapters.map((c) => c.id);
    [ids[idx], ids[target]] = [ids[target], ids[idx]];
    await reorderChapters(ids);
  };

  const formatChapterHeading = (ch: Chapter) => {
    if (!ch.chapterNumber) return ch.title;
    const isListSection =
      ch.chapterType.includes('Prose') ||
      ch.chapterType.includes('Poetry') ||
      ch.chapterType.includes('Supplementary') ||
      ch.chapterType.includes('Grammar') ||
      ch.chapterType.includes('Writing');
    return isListSection ? `${ch.chapterNumber}. ${ch.title}` : `Ch. ${ch.chapterNumber} · ${ch.title}`;
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="space-y-6"
    >
      <button
        type="button"
        onClick={() => navigate('/subjects')}
        className="flex items-center gap-1.5 text-sm font-medium text-[var(--sn-ink-muted)] hover:text-[var(--sn-ink)]"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>All Subjects</span>
      </button>

      {/* Subject Header Card */}
      <section className="card-surface rounded-[22px] p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-4">
            <div
              className="flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl"
              style={{
                backgroundColor: subject.accentSoftHex,
                color: subject.accentHex,
              }}
            >
              <SubjectIcon name={subject.icon} className="h-7 w-7" />
            </div>
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-[var(--sn-ink)]">
                {subject.name}
              </h1>
              {subject.bengaliName && (
                <p className="font-bn mt-0.5 text-sm text-[var(--sn-ink-muted)]">
                  {subject.bengaliName}
                </p>
              )}
              <p className="mt-2 text-xs text-[var(--sn-ink-muted)] tabular-nums">
                {completedCount}/{subjectChapters.length} chapters completed ({pct}%) · Focused:{' '}
                {formatDurationMinutes(actualFocusedMins)} · Est. remaining:{' '}
                {formatDurationMinutes(remainingEstMins)}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSubjectModalOpen(true)}
              className="flex h-9 items-center gap-1.5 rounded-xl border border-[var(--sn-border)] px-3 text-xs font-semibold text-[var(--sn-ink)] hover:bg-[var(--sn-surface-subtle)]"
            >
              <Edit3 className="h-3.5 w-3.5" />
              <span>Edit Subject</span>
            </button>
            <button
              type="button"
              onClick={() => setImportOpen(true)}
              className="flex h-9 items-center gap-1.5 rounded-xl border border-[var(--sn-border)] px-3 text-xs font-semibold text-[var(--sn-ink)] hover:bg-[var(--sn-surface-subtle)]"
            >
              <FileUp className="h-3.5 w-3.5 text-[var(--sn-primary)]" />
              <span>Import</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setEditingChapter(null);
                setChapterModalOpen(true);
              }}
              className="flex h-9 items-center gap-1.5 rounded-xl bg-[var(--sn-primary)] px-3.5 text-xs font-semibold text-white hover:bg-[var(--sn-primary-deep)]"
            >
              <Plus className="h-4 w-4" />
              <span>Add Chapter</span>
            </button>
          </div>
        </div>

        <div className="mt-5 h-2 w-full overflow-hidden rounded-full bg-[var(--sn-surface-subtle)]">
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{ width: `${pct}%`, backgroundColor: subject.accentHex }}
          />
        </div>
      </section>

      {/* Filters & Chapters List */}
      <section className="card-surface rounded-[22px] p-5 sm:p-6">
        <div className="space-y-3 pb-4 border-b border-[var(--sn-border)]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-bold text-[var(--sn-ink)]">
              Chapters ({filteredChapters.length})
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              {subjectChapters.length > 5 && (
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search chapters..."
                  aria-label="Search chapters"
                  className="font-bn h-8 w-44 sm:w-52 rounded-lg border border-[var(--sn-border)] bg-[var(--sn-surface)] px-2.5 text-xs text-[var(--sn-ink)] placeholder:text-[var(--sn-ink-muted)]"
                />
              )}
              <select
                aria-label="Filter by status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as ChapterStatus | 'all')}
                className="h-8 rounded-lg border border-[var(--sn-border)] bg-[var(--sn-surface)] px-2.5 text-xs text-[var(--sn-ink)]"
              >
                <option value="all">All statuses</option>
                <option value="not_started">Not Started</option>
                <option value="in_progress">In Progress</option>
                <option value="completed">Completed</option>
              </select>
              <select
                aria-label="Filter by priority"
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value as Priority | 'all')}
                className="h-8 rounded-lg border border-[var(--sn-border)] bg-[var(--sn-surface)] px-2.5 text-xs text-[var(--sn-ink)]"
              >
                <option value="all">All priorities</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>
          </div>

          {chapterSections.length >= 2 && (
            <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Chapter sections">
              <button
                type="button"
                role="tab"
                aria-selected={typeFilter === 'all'}
                onClick={() => setTypeFilter('all')}
                className={`h-8 rounded-lg px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
                  typeFilter === 'all'
                    ? 'bg-[var(--sn-primary-soft)] text-[var(--sn-primary-deep)]'
                    : 'text-[var(--sn-ink-muted)] hover:bg-[var(--sn-surface-subtle)] hover:text-[var(--sn-ink)]'
                }`}
              >
                All ({subjectChapters.length})
              </button>
              {chapterSections.map((sec) => {
                const active = typeFilter === sec.type;
                return (
                  <button
                    key={sec.type}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setTypeFilter(sec.type)}
                    className={`font-bn h-8 rounded-lg px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[var(--sn-primary-soft)] text-[var(--sn-primary-deep)]'
                        : 'text-[var(--sn-ink-muted)] hover:bg-[var(--sn-surface-subtle)] hover:text-[var(--sn-ink)]'
                    }`}
                  >
                    {sec.type} ({sec.total})
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {subjectChapters.length === 0 ? (
          <div className="py-14 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--sn-primary-soft)] text-[var(--sn-primary)]">
              <BookOpen className="h-6 w-6" />
            </div>
            <p className="mt-3 text-sm font-semibold text-[var(--sn-ink)]">
              Empty chapter collection
            </p>
            <p className="mt-1 mx-auto max-w-md text-xs text-[var(--sn-ink-muted)] leading-relaxed">
              No chapters have been added for this subject yet. Add chapters manually or import your syllabus as JSON or CSV.
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setEditingChapter(null);
                  setChapterModalOpen(true);
                }}
                className="h-10 rounded-xl bg-[var(--sn-primary)] px-4 text-sm font-semibold text-white hover:bg-[var(--sn-primary-deep)]"
              >
                Add first chapter
              </button>
              <button
                type="button"
                onClick={() => setImportOpen(true)}
                className="h-10 rounded-xl border border-[var(--sn-border)] px-4 text-sm font-medium text-[var(--sn-ink)] hover:bg-[var(--sn-surface-subtle)]"
              >
                Import JSON / CSV
              </button>
            </div>
          </div>
        ) : filteredChapters.length === 0 ? (
          <p className="py-10 text-center text-xs text-[var(--sn-ink-muted)]">
            No chapters match the current filter.
          </p>
        ) : (
          <div className="mt-4 space-y-6">
            {groupedChapters.map((group) => (
              <div key={group.label ?? 'all-chapters'}>
                {group.label && (
                  <div className="mb-2 flex items-center justify-between gap-2 border-b border-[var(--sn-border)] pb-2">
                    <h3 className="font-bn text-xs font-bold uppercase tracking-wide text-[var(--sn-primary-deep)]">
                      {group.label}
                    </h3>
                    <span className="text-[11px] font-medium tabular-nums text-[var(--sn-ink-muted)]">
                      {group.done}/{group.total} completed
                    </span>
                  </div>
                )}
                <div className="divide-y divide-[var(--sn-border)]">
                  {group.items.map((ch) => {
                    const isDone = ch.status === 'completed';
                    return (
                      <div
                        key={ch.id}
                        className="flex flex-col gap-2 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="flex items-start gap-3 min-w-0">
                          <button
                            type="button"
                            onClick={() => cycleStatus(ch)}
                            aria-label={`Change status for ${ch.title}`}
                            className="mt-0.5 shrink-0 text-[var(--sn-ink-muted)] hover:text-[var(--sn-primary)]"
                          >
                            {isDone ? (
                              <CheckCircle2 className="h-5 w-5 text-[#4F9A75] dark:text-[#75B995]" />
                            ) : (
                              <Circle
                                className={`h-5 w-5 ${
                                  ch.status === 'in_progress' ? 'text-[var(--sn-primary)]' : ''
                                }`}
                              />
                            )}
                          </button>
                          <div className="min-w-0">
                            <p
                              className={`font-bn text-sm font-semibold ${
                                isDone ? 'line-through text-[var(--sn-ink-muted)]' : 'text-[var(--sn-ink)]'
                              }`}
                            >
                              {formatChapterHeading(ch)}
                            </p>
                            {ch.bengaliTitle && ch.bengaliTitle !== ch.title && (
                              <p className="font-bn text-xs text-[var(--sn-ink-muted)]">{ch.bengaliTitle}</p>
                            )}
                            <p className="mt-1 text-[11px] text-[var(--sn-ink-muted)] tabular-nums">
                              {!group.label ? `${ch.chapterType} · ` : ''}
                              <span className={PRIORITY_META[ch.priority].textClass}>
                                {PRIORITY_META[ch.priority].label} priority
                              </span>{' '}
                              ·{' '}
                              <span className={CHAPTER_STATUS_META[ch.status].textClass}>
                                {CHAPTER_STATUS_META[ch.status].label}
                              </span>{' '}
                              · Est. {formatDurationMinutes(ch.estimatedMinutes)}
                              {ch.actualMinutes > 0 ? ` · Actual ${formatDurationMinutes(ch.actualMinutes)}` : ''}
                              {ch.deadline ? ` · Due ${formatShortDate(ch.deadline)}` : ''}
                              {ch.sourcePage ? ` · ${ch.sourcePage}` : ''}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-0.5 pl-8 sm:pl-0 shrink-0">
                          <button
                            type="button"
                            onClick={() => moveChapter(ch.id, -1)}
                            aria-label={`Move ${ch.title} up`}
                            className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--sn-ink-muted)] hover:bg-[var(--sn-surface-subtle)]"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveChapter(ch.id, 1)}
                            aria-label={`Move ${ch.title} down`}
                            className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--sn-ink-muted)] hover:bg-[var(--sn-surface-subtle)]"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => duplicateChapter(ch)}
                            aria-label={`Duplicate ${ch.title}`}
                            className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--sn-ink-muted)] hover:bg-[var(--sn-surface-subtle)]"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingChapter(ch);
                              setChapterModalOpen(true);
                            }}
                            aria-label={`Edit ${ch.title}`}
                            className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--sn-ink-muted)] hover:bg-[var(--sn-surface-subtle)] hover:text-[var(--sn-primary-deep)]"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              await deleteChapter(ch.id);
                              showToast('info', 'Chapter deleted');
                            }}
                            aria-label={`Delete ${ch.title}`}
                            className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--sn-ink-muted)] hover:bg-[#FDEEEF] hover:text-[#C75C5C]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <ChapterModal
        open={chapterModalOpen}
        onClose={() => setChapterModalOpen(false)}
        subjectId={subject.id}
        initialChapter={editingChapter}
        nextOrder={subjectChapters.length + 1}
        onSave={async (ch) => {
          await saveChapter(ch);
          showToast('success', editingChapter ? 'Chapter updated' : 'Chapter added', ch.title);
        }}
        onDelete={async (id) => {
          await deleteChapter(id);
          showToast('info', 'Chapter deleted');
        }}
      />

      <SubjectModal
        open={subjectModalOpen}
        onClose={() => setSubjectModalOpen(false)}
        initialSubject={subject}
        existingSubjects={subjects}
        onSave={async (subj) => {
          await saveSubject(subj);
          showToast('success', 'Subject updated', subj.name);
        }}
        onDelete={async (id) => {
          await deleteSubjectCascade(id);
          showToast('info', 'Subject deleted');
          navigate('/subjects');
        }}
      />

      <ChapterImportModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        subjects={subjects}
        existingChapters={chapters}
        fallbackSubjectId={subject.id}
      />
    </motion.div>
  );
}
