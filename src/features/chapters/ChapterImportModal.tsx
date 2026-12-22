import { useState, type ChangeEvent } from 'react';
import { AlertTriangle, CheckCircle2, FileUp } from 'lucide-react';
import { Modal } from '../../components/common/Modal';
import { bulkImportChapters, makeId } from '../../database/repository';
import { useToast } from '../../contexts/ToastContext';
import {
  parseChaptersFromFileText,
  type ParsedChapterRow,
} from '../../utils/importExportUtils';
import type { Chapter, Subject } from '../../types/models';

interface ChapterImportModalProps {
  open: boolean;
  onClose: () => void;
  subjects: Subject[];
  existingChapters: Chapter[];
  fallbackSubjectId?: string;
}

export function ChapterImportModal({
  open,
  onClose,
  subjects,
  existingChapters,
  fallbackSubjectId,
}: ChapterImportModalProps) {
  const { showToast } = useToast();
  const [fileName, setFileName] = useState('');
  const [rows, setRows] = useState<ParsedChapterRow[]>([]);
  const [parseError, setParseError] = useState<string | null>(null);
  const [skipDuplicates, setSkipDuplicates] = useState(true);
  const [summary, setSummary] = useState<{ imported: number; skipped: number } | null>(null);

  const reset = () => {
    setFileName('');
    setRows([]);
    setParseError(null);
    setSummary(null);
  };

  const handleFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    setSummary(null);
    try {
      const text = await file.text();
      const result = parseChaptersFromFileText(
        text,
        file.name,
        subjects,
        existingChapters,
        fallbackSubjectId
      );
      if (result.error) {
        setParseError(result.error);
        setRows([]);
      } else {
        setParseError(null);
        setRows(result.rows);
      }
    } catch {
      setParseError('Could not read the selected file.');
      setRows([]);
    }
    e.target.value = '';
  };

  const validRows = rows.filter(
    (r) => r.errors.length === 0 && r.matchedSubjectId && (!skipDuplicates || !r.isDuplicate)
  );
  const invalidCount = rows.filter((r) => r.errors.length > 0).length;
  const duplicateCount = rows.filter((r) => r.isDuplicate).length;

  const handleImport = async () => {
    if (validRows.length === 0) return;
    const now = new Date().toISOString();
    const orderBySubject = new Map<string, number>();
    for (const ch of existingChapters) {
      orderBySubject.set(
        ch.subjectId,
        Math.max(orderBySubject.get(ch.subjectId) ?? 0, ch.displayOrder)
      );
    }

    const toInsert: Chapter[] = validRows.map((r) => {
      const sid = r.matchedSubjectId!;
      const nextOrder = (orderBySubject.get(sid) ?? 0) + 1;
      orderBySubject.set(sid, nextOrder);
      return {
        id: makeId('ch'),
        subjectId: sid,
        chapterNumber: r.chapterNumber,
        title: r.title,
        bengaliTitle: r.bengaliTitle,
        chapterType: r.chapterType,
        priority: r.priority,
        status: r.status,
        estimatedMinutes: r.estimatedMinutes,
        actualMinutes: 0,
        deadline: r.deadline,
        notes: r.notes,
        sourcePage: r.sourcePage,
        displayOrder: nextOrder,
        createdAt: now,
        updatedAt: now,
      };
    });

    await bulkImportChapters(toInsert);
    setSummary({
      imported: toInsert.length,
      skipped: rows.length - toInsert.length,
    });
    showToast('success', 'Chapters imported', `Added ${toInsert.length} verified chapter(s).`);
  };

  return (
    <Modal
      open={open}
      onClose={() => {
        reset();
        onClose();
      }}
      title="Import Syllabus Chapters"
      subtitle="Upload a JSON or CSV file to preview, match subjects, detect duplicates, and import."
      maxWidthClass="max-w-2xl"
      footer={
        <>
          <button
            type="button"
            onClick={() => {
              reset();
              onClose();
            }}
            className="h-10 rounded-xl border border-[var(--sn-border)] px-4 text-sm font-medium text-[var(--sn-ink)]"
          >
            {summary ? 'Done' : 'Cancel'}
          </button>
          {!summary && rows.length > 0 && (
            <button
              type="button"
              disabled={validRows.length === 0}
              onClick={handleImport}
              className="h-10 rounded-xl bg-[var(--sn-primary)] px-4 text-sm font-semibold text-white hover:bg-[var(--sn-primary-deep)] disabled:opacity-50"
            >
              Import {validRows.length} Chapter{validRows.length === 1 ? '' : 's'}
            </button>
          )}
        </>
      }
    >
      <div className="space-y-4">
        {summary ? (
          <div className="flex flex-col items-center py-8 text-center">
            <CheckCircle2 className="h-11 w-11 text-[#4F9A75] dark:text-[#75B995]" />
            <h3 className="mt-3 text-base font-bold text-[var(--sn-ink)]">Import complete</h3>
            <p className="mt-1 text-sm text-[var(--sn-ink-muted)] tabular-nums">
              Imported {summary.imported} chapter{summary.imported === 1 ? '' : 's'} · Skipped {summary.skipped}.
            </p>
          </div>
        ) : (
          <>
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[var(--sn-border)] bg-[var(--sn-surface-subtle)] px-6 py-7 text-center transition-colors hover:border-[var(--sn-primary)]">
              <FileUp className="h-7 w-7 text-[var(--sn-primary)]" />
              <span className="mt-2 text-sm font-semibold text-[var(--sn-ink)]">
                {fileName || 'Choose JSON or CSV file'}
              </span>
              <span className="mt-1 text-xs text-[var(--sn-ink-muted)]">
                Columns: subject, chapterNumber, title, bengaliTitle, chapterType, priority, status, estimatedMinutes, deadline, sourcePage, notes
              </span>
              <input
                type="file"
                accept=".json,.csv,application/json,text/csv"
                onChange={handleFile}
                className="hidden"
              />
            </label>

            {parseError && (
              <div className="flex items-start gap-2 rounded-xl bg-[#FDEEEF] px-3.5 py-2.5 text-xs text-[#B84A4A] dark:bg-[#3A2022] dark:text-[#EB8A8A]">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{parseError}</span>
              </div>
            )}

            {rows.length > 0 && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="text-[var(--sn-ink-muted)] tabular-nums">
                    {rows.length} rows · {validRows.length} ready · {duplicateCount} duplicates · {invalidCount} invalid
                  </span>
                  <label className="flex items-center gap-2 text-[var(--sn-ink)] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={skipDuplicates}
                      onChange={(e) => setSkipDuplicates(e.target.checked)}
                      className="h-4 w-4 rounded accent-[var(--sn-primary)]"
                    />
                    <span>Skip duplicates</span>
                  </label>
                </div>

                <div className="max-h-64 overflow-auto rounded-xl border border-[var(--sn-border)]">
                  <table className="w-full text-left text-xs">
                    <thead className="sticky top-0 bg-[var(--sn-surface-subtle)] text-[var(--sn-ink-muted)]">
                      <tr>
                        <th className="px-3 py-2 font-semibold">#</th>
                        <th className="px-3 py-2 font-semibold">Subject</th>
                        <th className="px-3 py-2 font-semibold">Chapter</th>
                        <th className="px-3 py-2 font-semibold">State</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--sn-border)]">
                      {rows.map((r) => {
                        const willSkip = r.errors.length > 0 || (skipDuplicates && r.isDuplicate);
                        return (
                          <tr
                            key={r.rowIndex}
                            className={willSkip ? 'opacity-60' : ''}
                          >
                            <td className="px-3 py-2 tabular-nums">{r.chapterNumber || r.rowIndex}</td>
                            <td className="px-3 py-2">{r.subjectName || '—'}</td>
                            <td className="px-3 py-2 font-medium text-[var(--sn-ink)]">
                              {r.title || '—'}
                              {r.bengaliTitle && (
                                <span className="font-bn block text-[11px] font-normal text-[var(--sn-ink-muted)]">
                                  {r.bengaliTitle}
                                </span>
                              )}
                            </td>
                            <td className="px-3 py-2">
                              {r.errors.length > 0 ? (
                                <span className="text-[#B84A4A]">{r.errors[0]}</span>
                              ) : r.isDuplicate ? (
                                <span className="text-[#9F6A20]">Duplicate</span>
                              ) : (
                                <span className="text-[#3F7E5F]">Ready</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </Modal>
  );
}
