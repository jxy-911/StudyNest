import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { ArrowDown, ArrowUp, ChevronRight, FileUp, Plus } from 'lucide-react';
import {
  deleteSubjectCascade,
  reorderSubjects,
  saveSubject,
} from '../database/repository';
import { useToast } from '../contexts/ToastContext';
import { SubjectIcon } from '../components/common/SubjectIcon';
import { SubjectModal } from '../features/subjects/SubjectModal';
import { ChapterImportModal } from '../features/chapters/ChapterImportModal';
import { formatDurationMinutes } from '../utils/timeUtils';
import type { Chapter, FocusSessionRecord, Subject } from '../types/models';

interface SubjectsPageProps {
  subjects: Subject[];
  chapters: Chapter[];
  focusRecords: FocusSessionRecord[];
}

export function SubjectsPage({ subjects, chapters, focusRecords }: SubjectsPageProps) {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [subjectModalOpen, setSubjectModalOpen] = useState(false);
  const [editingSubject, setEditingSubject] = useState<Subject | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [reorderMode, setReorderMode] = useState(false);

  const statsBySubject = useMemo(() => {
    const map = new Map<
      string,
      {
        total: number;
        completed: number;
        pending: number;
        pct: number;
        remainingMinutes: number;
        actualFocusedMinutes: number;
      }
    >();

    for (const s of subjects) {
      const chs = chapters.filter((c) => c.subjectId === s.id);
      const completed = chs.filter((c) => c.status === 'completed').length;
      const pending = chs.length - completed;
      const pct = chs.length > 0 ? Math.round((completed / chs.length) * 100) : 0;
      const remainingMinutes = chs
        .filter((c) => c.status !== 'completed')
        .reduce((sum, c) => sum + Math.max(0, c.estimatedMinutes), 0);
      const actualFocusedSecs = focusRecords
        .filter((r) => r.subjectId === s.id)
        .reduce((sum, r) => sum + r.focusedSeconds, 0);

      map.set(s.id, {
        total: chs.length,
        completed,
        pending,
        pct,
        remainingMinutes,
        actualFocusedMinutes: Math.round(actualFocusedSecs / 60),
      });
    }
    return map;
  }, [subjects, chapters, focusRecords]);

  const moveSubject = async (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= subjects.length) return;
    const ids = subjects.map((s) => s.id);
    [ids[idx], ids[target]] = [ids[target], ids[idx]];
    await reorderSubjects(ids);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="space-y-6"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--sn-ink)]">
            Subjects
          </h1>
          <p className="mt-1 text-sm text-[var(--sn-ink-muted)] tabular-nums">
            {subjects.length} subjects · {chapters.length} chapters recorded
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setReorderMode((v) => !v)}
            className={`h-10 rounded-xl border px-3.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              reorderMode
                ? 'border-[var(--sn-primary)] bg-[var(--sn-primary-soft)] text-[var(--sn-primary-deep)]'
                : 'border-[var(--sn-border)] bg-[var(--sn-surface)] text-[var(--sn-ink)] hover:bg-[var(--sn-surface-subtle)]'
            }`}
          >
            {reorderMode ? 'Done reordering' : 'Reorder'}
          </button>
          <button
            type="button"
            onClick={() => setImportOpen(true)}
            className="flex h-10 items-center gap-1.5 rounded-xl border border-[var(--sn-border)] bg-[var(--sn-surface)] px-3.5 text-xs font-semibold text-[var(--sn-ink)] hover:bg-[var(--sn-surface-subtle)] whitespace-nowrap"
          >
            <FileUp className="h-3.5 w-3.5 text-[var(--sn-primary)]" />
            <span>Import JSON / CSV</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingSubject(null);
              setSubjectModalOpen(true);
            }}
            className="flex h-10 items-center gap-1.5 rounded-xl bg-[var(--sn-primary)] px-4 text-sm font-semibold text-white hover:bg-[var(--sn-primary-deep)] whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            <span>Add Subject</span>
          </button>
        </div>
      </div>

      {/* Subject Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {subjects.map((subject, idx) => {
          const st = statsBySubject.get(subject.id)!;
          return (
            <div
              key={subject.id}
              className="card-surface rounded-[20px] p-5 transition-colors hover:border-[#C5D8F5] dark:hover:border-[#344C78] flex flex-col justify-between gap-4"
            >
              <div className="flex items-start justify-between gap-3">
                <button
                  type="button"
                  onClick={() => navigate(`/subjects/${subject.id}`)}
                  className="flex flex-1 items-start gap-3.5 text-left min-w-0"
                >
                  <div
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl"
                    style={{
                      backgroundColor: subject.accentSoftHex,
                      color: subject.accentHex,
                    }}
                  >
                    <SubjectIcon name={subject.icon} className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h2 className="text-sm font-bold text-[var(--sn-ink)] leading-snug">
                      {subject.name}
                    </h2>
                    {subject.bengaliName && (
                      <p className="font-bn mt-0.5 text-xs text-[var(--sn-ink-muted)] truncate">
                        {subject.bengaliName}
                      </p>
                    )}
                  </div>
                </button>

                {reorderMode ? (
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveSubject(idx, -1)}
                      aria-label={`Move ${subject.name} up`}
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--sn-border)] text-[var(--sn-ink-muted)] disabled:opacity-30"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === subjects.length - 1}
                      onClick={() => moveSubject(idx, 1)}
                      aria-label={`Move ${subject.name} down`}
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--sn-border)] text-[var(--sn-ink-muted)] disabled:opacity-30"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => navigate(`/subjects/${subject.id}`)}
                    aria-label={`Open ${subject.name}`}
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--sn-ink-muted)] hover:bg-[var(--sn-surface-subtle)] hover:text-[var(--sn-ink)]"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                )}
              </div>

              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs tabular-nums">
                  <span className="text-[var(--sn-ink-muted)]">
                    {st.total === 0
                      ? 'No chapters yet'
                      : `${st.completed}/${st.total} completed · ${st.pending} pending`}
                  </span>
                  <span className="font-semibold text-[var(--sn-ink)]">{st.pct}%</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--sn-surface-subtle)]">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${st.pct}%`,
                      backgroundColor: subject.accentHex,
                    }}
                  />
                </div>
                <div className="flex items-center justify-between pt-0.5 text-[11px] text-[var(--sn-ink-muted)] tabular-nums">
                  <span>Focused: {formatDurationMinutes(st.actualFocusedMinutes)}</span>
                  <span>
                    {st.remainingMinutes > 0
                      ? `Est. left: ${formatDurationMinutes(st.remainingMinutes)}`
                      : 'Est. left: 0m'}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <SubjectModal
        open={subjectModalOpen}
        onClose={() => setSubjectModalOpen(false)}
        initialSubject={editingSubject}
        existingSubjects={subjects}
        onSave={async (subj) => {
          await saveSubject(subj);
          showToast('success', editingSubject ? 'Subject updated' : 'Subject added', subj.name);
        }}
        onDelete={async (id) => {
          await deleteSubjectCascade(id);
          showToast('info', 'Subject deleted');
        }}
      />

      <ChapterImportModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        subjects={subjects}
        existingChapters={chapters}
      />
    </motion.div>
  );
}
