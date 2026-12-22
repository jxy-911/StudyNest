import { useState } from 'react';
import { AlertCircle, Brain, ChevronDown, ChevronUp, Loader2, Send } from 'lucide-react';
import { Modal } from '../../components/common/Modal';
import { calculateDayAllocation, getWeekdayIndex } from '../../utils/scheduleUtils';
import { formatDurationMinutes, toLocalDateKey } from '../../utils/timeUtils';
import type {
  Chapter,
  FocusSessionRecord,
  PlannedSession,
  RoutineActivity,
  Subject,
  UserSettings,
} from '../../types/models';

interface StudyStrategistModalProps {
  open: boolean;
  onClose: () => void;
  settings: UserSettings;
  subjects: Subject[];
  chapters: Chapter[];
  routineActivities: RoutineActivity[];
  plannedSessions: PlannedSession[];
  focusRecords: FocusSessionRecord[];
}

const SAMPLE_PROMPTS = [
  'How should I balance Physics, Higher Math, and Bangla across my Teacher Days and Regular Days this week?',
  'Which of my pending chapters should I prioritize first based on deadlines and study time?',
  'Design an exam-week pacing plan that respects my morning sessions and 6:00 PM – 7:00 PM model tests.',
];

export function StudyStrategistModal({
  open,
  onClose,
  settings,
  subjects,
  chapters,
  routineActivities,
  plannedSessions,
  focusRecords,
}: StudyStrategistModalProps) {
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [answer, setAnswer] = useState<string | null>(null);
  const [thoughtSummary, setThoughtSummary] = useState<string | null>(null);
  const [showThoughts, setShowThoughts] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const buildContextSummary = () => {
    const todayKey = toLocalDateKey(new Date());
    const activeTpl = settings.activeRoutineTemplateId || 'regular_school_day';
    const satAlloc = calculateDayAllocation(routineActivities, activeTpl, 6);
    const sunAlloc = calculateDayAllocation(routineActivities, activeTpl, 0);
    const pendingChapters = chapters.filter((c) => c.status !== 'completed');
    const focusedBySubj = new Map<string, number>();
    for (const r of focusRecords) {
      if (!r.subjectId) continue;
      focusedBySubj.set(r.subjectId, (focusedBySubj.get(r.subjectId) ?? 0) + r.focusedSeconds);
    }

    return {
      today: todayKey,
      weekday: getWeekdayIndex(todayKey),
      timeFormat: '12-hour AM/PM',
      routineSummary: {
        teacherDays: 'Saturday, Monday, Tuesday (7:30 PM–8:30 PM Teacher, 9:00 PM–11:00 PM Online Class)',
        regularDays: 'Sunday, Wednesday, Thursday, Friday (7:00 PM–11:00 PM Flexible Evening Study)',
        teacherDayAcademic: formatDurationMinutes(satAlloc.totalAcademicMinutes),
        regularDayAcademic: formatDurationMinutes(sunAlloc.totalAcademicMinutes),
      },
      subjects: subjects.map((s) => ({
        name: s.name,
        totalChapters: chapters.filter((c) => c.subjectId === s.id).length,
        completedChapters: chapters.filter((c) => c.subjectId === s.id && c.status === 'completed').length,
        actualFocusedMinutes: Math.round((focusedBySubj.get(s.id) ?? 0) / 60),
      })),
      pendingChapters: pendingChapters.slice(0, 40).map((c) => ({
        subject: subjects.find((s) => s.id === c.subjectId)?.name ?? c.subjectId,
        number: c.chapterNumber,
        title: c.title,
        priority: c.priority,
        status: c.status,
        estimatedMinutes: c.estimatedMinutes,
        deadline: c.deadline || null,
      })),
      upcomingPlannedCount: plannedSessions.filter((s) => s.date >= todayKey && s.status === 'planned').length,
    };
  };

  const handleAsk = async (promptText?: string) => {
    const q = (promptText ?? question).trim();
    if (!q) {
      setError('Enter a study-planning question first.');
      return;
    }
    setQuestion(q);
    setLoading(true);
    setError(null);
    setAnswer(null);
    setThoughtSummary(null);

    try {
      const res = await fetch('/api/ai/strategist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: q,
          academicContext: buildContextSummary(),
        }),
      });

      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        throw new Error(
          'Deep Study Strategist requires the live backend server. Core StudyNest features remain 100% functional offline.'
        );
      }

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || `Request failed (${res.status}).`);
      }
      setAnswer(data.answer || 'No response returned.');
      setThoughtSummary(data.thoughtSummary || null);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not reach the Study Strategist endpoint.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Study Strategist"
      subtitle="Optional deep-reasoning advisor for complex weekly planning and exam pacing."
      maxWidthClass="max-w-2xl"
    >
      <div className="space-y-4">
        <div className="space-y-1.5">
          <label htmlFor="ai-q" className="block text-xs font-medium text-[var(--sn-ink-muted)]">
            Ask a complex academic planning question
          </label>
          <textarea
            id="ai-q"
            rows={3}
            value={question}
            onChange={(e) => {
              setQuestion(e.target.value);
              setError(null);
            }}
            placeholder="e.g., How should I distribute my pending chapters across this week without overlapping teacher sessions or online classes?"
            className="w-full rounded-xl border border-[var(--sn-border)] bg-[var(--sn-surface)] px-3.5 py-2.5 text-sm text-[var(--sn-ink)] placeholder:text-[var(--sn-ink-muted)]"
          />
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <span className="text-[11px] text-[var(--sn-ink-muted)]">
              Uses high-depth reasoning with your live StudyNest snapshot (12-hour format).
            </span>
            <button
              type="button"
              disabled={loading}
              onClick={() => handleAsk()}
              className="flex h-9 items-center gap-1.5 rounded-xl bg-[var(--sn-primary)] px-4 text-xs font-semibold text-white hover:bg-[var(--sn-primary-deep)] disabled:opacity-60"
            >
              {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
              <span>{loading ? 'Thinking deeply…' : 'Ask Strategist'}</span>
            </button>
          </div>
        </div>

        {/* Starter Prompts */}
        {!answer && !loading && (
          <div className="space-y-1.5">
            <p className="text-[11px] font-medium text-[var(--sn-ink-muted)]">Suggestions</p>
            <div className="space-y-1.5">
              {SAMPLE_PROMPTS.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => handleAsk(p)}
                  className="block w-full rounded-xl border border-[var(--sn-border)] bg-[var(--sn-surface-subtle)] px-3.5 py-2 text-left text-xs text-[var(--sn-ink)] transition-colors hover:border-[var(--sn-primary)]"
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
        )}

        {error && (
          <div className="flex items-start gap-2.5 rounded-xl bg-[#FDEEEF] px-3.5 py-3 text-xs text-[#B84A4A] dark:bg-[#3A2022] dark:text-[#EB8A8A]">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {loading && (
          <div className="flex items-center gap-3 rounded-2xl bg-[var(--sn-primary-soft)] px-4 py-5 text-sm text-[var(--sn-primary-deep)]">
            <Brain className="h-5 w-5 shrink-0" />
            <div>
              <p className="font-semibold">Analyzing your routine, subjects, and priorities…</p>
              <p className="text-xs opacity-80">Deep reasoning takes a few extra seconds.</p>
            </div>
          </div>
        )}

        {answer && (
          <div className="space-y-3 rounded-2xl border border-[var(--sn-border)] bg-[var(--sn-surface-subtle)] p-4">
            {thoughtSummary && (
              <div className="border-b border-[var(--sn-border)] pb-2.5">
                <button
                  type="button"
                  onClick={() => setShowThoughts((v) => !v)}
                  className="flex items-center gap-1.5 text-xs font-semibold text-[var(--sn-ink-muted)] hover:text-[var(--sn-ink)]"
                >
                  <Brain className="h-3.5 w-3.5" />
                  <span>Reasoning summary</span>
                  {showThoughts ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                </button>
                {showThoughts && (
                  <p className="mt-2 text-xs leading-relaxed text-[var(--sn-ink-muted)] whitespace-pre-wrap">
                    {thoughtSummary}
                  </p>
                )}
              </div>
            )}
            <div className="text-sm leading-relaxed text-[var(--sn-ink)] whitespace-pre-wrap">
              {answer}
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
