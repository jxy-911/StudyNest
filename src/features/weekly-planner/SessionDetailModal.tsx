import { CheckCircle2, Circle, Edit3, Play, Trash2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Modal } from '../../components/common/Modal';
import { SubjectIcon } from '../../components/common/SubjectIcon';
import { useTimer } from '../../contexts/TimerContext';
import { CATEGORY_META, DAY_NAMES, PRIORITY_META } from '../../utils/constants';
import { getWeekdayIndex } from '../../utils/scheduleUtils';
import {
  formatDurationMinutes,
  formatReadableDate,
  formatTimeRange,
} from '../../utils/timeUtils';
import type {
  Chapter,
  PlannedSession,
  Subject,
  TimeFormatPreference,
} from '../../types/models';

interface SessionDetailModalProps {
  session: PlannedSession | null;
  onClose: () => void;
  subject: Subject | undefined;
  chapters: Chapter[];
  weekDates: string[];
  timeFormat: TimeFormatPreference;
  onToggleComplete: (session: PlannedSession) => Promise<void>;
  onMoveToDate: (session: PlannedSession, targetDate: string) => Promise<void>;
  onEdit: (session: PlannedSession) => void;
  onDelete: (id: string) => Promise<void>;
}

export function SessionDetailModal({
  session,
  onClose,
  subject,
  chapters,
  weekDates,
  timeFormat,
  onToggleComplete,
  onMoveToDate,
  onEdit,
  onDelete,
}: SessionDetailModalProps) {
  const navigate = useNavigate();
  const { setAssociation } = useTimer();

  if (!session) return null;

  const assignedChapters = session.chapterIds
    .map((id) => chapters.find((c) => c.id === id))
    .filter((c): c is Chapter => Boolean(c));

  const startFocus = () => {
    setAssociation({
      subjectId: session.subjectId,
      chapterId: assignedChapters[0]?.id ?? null,
      plannedSessionId: session.id,
      category: session.category,
    });
    onClose();
    navigate('/focus');
  };

  return (
    <Modal
      open={Boolean(session)}
      onClose={onClose}
      title={subject?.name ?? 'Study Session'}
      subtitle={`${formatReadableDate(session.date)} · ${formatTimeRange(session.startMinutes, session.endMinutes, timeFormat)}`}
      maxWidthClass="max-w-lg"
      footer={
        <div className="flex w-full flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => {
                onClose();
                onEdit(session);
              }}
              className="flex h-10 items-center gap-1.5 rounded-xl px-3 text-sm font-medium text-[var(--sn-ink)] hover:bg-[var(--sn-surface-subtle)]"
            >
              <Edit3 className="h-4 w-4" />
              <span>Edit</span>
            </button>
            <button
              type="button"
              onClick={async () => {
                await onDelete(session.id);
                onClose();
              }}
              className="flex h-10 items-center gap-1.5 rounded-xl px-3 text-sm font-medium text-[#C75C5C] hover:bg-[#FDEEEF] dark:hover:bg-[#3A2022]"
            >
              <Trash2 className="h-4 w-4" />
              <span>Delete</span>
            </button>
          </div>
          <button
            type="button"
            onClick={startFocus}
            className="flex h-10 items-center gap-2 rounded-xl bg-[var(--sn-primary)] px-4 text-sm font-semibold text-white hover:bg-[var(--sn-primary-deep)]"
          >
            <Play className="h-4 w-4 fill-current" />
            <span>Start Focus</span>
          </button>
        </div>
      }
    >
      <div className="space-y-5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className="flex h-11 w-11 items-center justify-center rounded-2xl shrink-0"
              style={{
                backgroundColor: subject?.accentSoftHex ?? '#E6F0FF',
                color: subject?.accentHex ?? '#4387E8',
              }}
            >
              <SubjectIcon name={subject?.icon ?? 'BookOpen'} className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-[var(--sn-ink)]">
                {CATEGORY_META[session.category].label}
              </p>
              <p className="text-xs text-[var(--sn-ink-muted)] tabular-nums">
                {formatDurationMinutes(session.expectedMinutes)} · {PRIORITY_META[session.priority].label} priority
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onToggleComplete(session)}
            className={`flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors ${
              session.status === 'completed'
                ? 'border-[#75B995] bg-[#EDF7F2] text-[#3F7E5F] dark:bg-[#1B3328] dark:text-[#75B995]'
                : 'border-[var(--sn-border)] text-[var(--sn-ink)] hover:bg-[var(--sn-surface-subtle)]'
            }`}
          >
            {session.status === 'completed' ? (
              <>
                <CheckCircle2 className="h-4 w-4" />
                <span>Completed</span>
              </>
            ) : (
              <>
                <Circle className="h-4 w-4" />
                <span>Mark Done</span>
              </>
            )}
          </button>
        </div>

        {/* Chapters */}
        <div className="space-y-2">
          <p className="text-xs font-semibold text-[var(--sn-ink)]">Assigned chapters</p>
          {assignedChapters.length === 0 ? (
            <p className="text-xs text-[var(--sn-ink-muted)]">
              No specific chapters assigned — open study for {subject?.name ?? 'this subject'}.
            </p>
          ) : (
            <ol className="space-y-1.5">
              {assignedChapters.map((ch, idx) => (
                <li
                  key={ch.id}
                  className="flex items-center justify-between gap-2 rounded-xl bg-[var(--sn-surface-subtle)] px-3.5 py-2.5 text-sm"
                >
                  <span className="font-medium text-[var(--sn-ink)] truncate">
                    {idx + 1}. {ch.chapterNumber ? `Ch. ${ch.chapterNumber}: ` : ''}
                    {ch.title}
                  </span>
                  <span className="text-xs text-[var(--sn-ink-muted)] shrink-0 tabular-nums">
                    {formatDurationMinutes(ch.estimatedMinutes)}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </div>

        {/* Notes */}
        {session.notes && (
          <div className="space-y-1">
            <p className="text-xs font-semibold text-[var(--sn-ink)]">Notes</p>
            <p className="text-sm leading-relaxed text-[var(--sn-ink-muted)] whitespace-pre-wrap">
              {session.notes}
            </p>
          </div>
        )}

        {/* Quick Reschedule within Current Week */}
        <div className="space-y-2 border-t border-[var(--sn-border)] pt-4">
          <p className="text-xs font-semibold text-[var(--sn-ink)]">Move to another weekday</p>
          <div className="flex flex-wrap gap-1.5">
            {weekDates.map((d) => {
              const wd = getWeekdayIndex(d);
              const isCurrent = d === session.date;
              return (
                <button
                  key={d}
                  type="button"
                  disabled={isCurrent}
                  onClick={async () => {
                    await onMoveToDate(session, d);
                    onClose();
                  }}
                  className={`h-8 rounded-lg px-2.5 text-xs font-semibold transition-colors ${
                    isCurrent
                      ? 'bg-[var(--sn-primary)] text-white'
                      : 'border border-[var(--sn-border)] text-[var(--sn-ink-muted)] hover:bg-[var(--sn-surface-subtle)] hover:text-[var(--sn-ink)]'
                  }`}
                >
                  {DAY_NAMES[wd].short}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </Modal>
  );
}
