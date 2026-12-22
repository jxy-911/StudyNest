import type { Chapter, ChapterStatus, Priority, StudyNestBackup, Subject } from '../types/models';

export interface ParsedChapterRow {
  rowIndex: number;
  subjectName: string;
  matchedSubjectId: string | null;
  chapterNumber: string;
  title: string;
  bengaliTitle: string;
  chapterType: string;
  priority: Priority;
  status: ChapterStatus;
  estimatedMinutes: number;
  deadline: string;
  notes: string;
  sourcePage: string;
  isDuplicate: boolean;
  errors: string[];
}

function normalizePriority(val: unknown): Priority {
  const s = String(val ?? '').trim().toLowerCase();
  if (s === 'high') return 'high';
  if (s === 'low') return 'low';
  return 'medium';
}

function normalizeStatus(val: unknown): ChapterStatus {
  const s = String(val ?? '').trim().toLowerCase().replace(/\s+/g, '_');
  if (s === 'completed' || s === 'done') return 'completed';
  if (s === 'in_progress' || s === 'started' || s === 'ongoing') return 'in_progress';
  return 'not_started';
}

/**
 * Simple RFC-4180-compatible CSV parser handling quoted fields and escaped quotes.
 */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  const cleaned = text.replace(/^\uFEFF/, '');

  for (let i = 0; i < cleaned.length; i++) {
    const ch = cleaned[i];
    const next = cleaned[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        row.push(field.trim());
        field = '';
      } else if (ch === '\r' && next === '\n') {
        row.push(field.trim());
        if (row.some((c) => c.length > 0)) rows.push(row);
        row = [];
        field = '';
        i++;
      } else if (ch === '\n' || ch === '\r') {
        row.push(field.trim());
        if (row.some((c) => c.length > 0)) rows.push(row);
        row = [];
        field = '';
      } else {
        field += ch;
      }
    }
  }
  row.push(field.trim());
  if (row.some((c) => c.length > 0)) rows.push(row);
  return rows;
}

export function matchSubject(
  rawSubject: string,
  subjects: Subject[],
  fallbackSubjectId?: string
): Subject | null {
  const target = rawSubject.trim().toLowerCase();
  if (!target && fallbackSubjectId) {
    return subjects.find((s) => s.id === fallbackSubjectId) ?? null;
  }
  if (!target) return null;

  const exact = subjects.find(
    (s) =>
      s.id.toLowerCase() === target ||
      s.name.toLowerCase() === target ||
      s.bengaliName.toLowerCase() === target
  );
  if (exact) return exact;

  // Loose partial match
  return (
    subjects.find(
      (s) =>
        s.name.toLowerCase().includes(target) ||
        target.includes(s.name.toLowerCase())
    ) ?? null
  );
}

export function validateChapterImportRows(
  rawObjects: Record<string, unknown>[],
  subjects: Subject[],
  existingChapters: Chapter[],
  fallbackSubjectId?: string
): ParsedChapterRow[] {
  const existingKeySet = new Set(
    existingChapters.map((c) => `${c.subjectId}::${c.title.trim().toLowerCase()}`)
  );
  const seenInBatch = new Set<string>();

  return rawObjects.map((obj, idx) => {
    const errors: string[] = [];
    const get = (...keys: string[]): unknown => {
      for (const k of keys) {
        if (obj[k] !== undefined && obj[k] !== null) return obj[k];
        const lower = k.toLowerCase();
        const foundKey = Object.keys(obj).find((ok) => ok.toLowerCase() === lower);
        if (foundKey !== undefined) return obj[foundKey];
      }
      return '';
    };

    const subjectRaw = String(get('subject', 'subjectName', 'subject_name', 'subjectId', 'subject_id') ?? '').trim();
    const matched = matchSubject(subjectRaw, subjects, fallbackSubjectId);
    if (!matched) {
      errors.push(subjectRaw ? `Subject "${subjectRaw}" not found` : 'Missing subject name');
    }

    const chapterNumber = String(get('chapterNumber', 'chapter_number', 'number', 'no') ?? `${idx + 1}`).trim();
    const title = String(get('title', 'chapterTitle', 'chapter_title', 'name') ?? '').trim();
    if (!title) {
      errors.push('Missing chapter title');
    }

    const bengaliTitle = String(get('bengaliTitle', 'bengali_title', 'bnTitle', 'title_bn') ?? '').trim();
    const chapterType = String(get('chapterType', 'chapter_type', 'type') ?? 'General').trim() || 'General';
    const priority = normalizePriority(get('priority'));
    const status = normalizeStatus(get('status', 'completionStatus', 'completion_status'));

    const rawEst = get('estimatedMinutes', 'estimated_minutes', 'duration', 'estimatedDuration');
    const estimatedMinutes = Number(rawEst);
    const safeEst = Number.isFinite(estimatedMinutes) && estimatedMinutes > 0 ? Math.round(estimatedMinutes) : 60;

    const rawDeadline = String(get('deadline', 'dueDate', 'due_date') ?? '').trim();
    const validDeadline = /^\d{4}-\d{2}-\d{2}$/.test(rawDeadline) ? rawDeadline : '';
    if (rawDeadline && !validDeadline) {
      errors.push(`Invalid deadline "${rawDeadline}" (expected YYYY-MM-DD)`);
    }

    const notes = String(get('notes', 'description') ?? '').trim();
    const sourcePage = String(get('sourcePage', 'source_page', 'page', 'pages') ?? '').trim();

    const dedupeKey = matched && title ? `${matched.id}::${title.toLowerCase()}` : '';
    const isDuplicate =
      dedupeKey !== '' && (existingKeySet.has(dedupeKey) || seenInBatch.has(dedupeKey));
    if (dedupeKey) seenInBatch.add(dedupeKey);

    return {
      rowIndex: idx + 1,
      subjectName: matched?.name ?? subjectRaw,
      matchedSubjectId: matched?.id ?? null,
      chapterNumber,
      title,
      bengaliTitle,
      chapterType,
      priority,
      status,
      estimatedMinutes: safeEst,
      deadline: validDeadline,
      notes,
      sourcePage,
      isDuplicate,
      errors,
    };
  });
}

export function parseChaptersFromFileText(
  text: string,
  fileName: string,
  subjects: Subject[],
  existingChapters: Chapter[],
  fallbackSubjectId?: string
): { rows: ParsedChapterRow[]; error?: string } {
  const isJson = fileName.toLowerCase().endsWith('.json') || text.trim().startsWith('[') || text.trim().startsWith('{');
  if (isJson) {
    try {
      const parsed = JSON.parse(text);
      const arr = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed?.chapters)
          ? parsed.chapters
          : null;
      if (!arr) {
        return { rows: [], error: 'JSON must be an array of chapters or an object with a "chapters" array.' };
      }
      return {
        rows: validateChapterImportRows(arr as Record<string, unknown>[], subjects, existingChapters, fallbackSubjectId),
      };
    } catch {
      return { rows: [], error: 'Invalid JSON file format.' };
    }
  }

  const csvRows = parseCsv(text);
  if (csvRows.length < 2) {
    return { rows: [], error: 'CSV must include a header row and at least one chapter row.' };
  }
  const headers = csvRows[0];
  const objects = csvRows.slice(1).map((cells) => {
    const obj: Record<string, unknown> = {};
    headers.forEach((h, i) => {
      obj[h] = cells[i] ?? '';
    });
    return obj;
  });
  return {
    rows: validateChapterImportRows(objects, subjects, existingChapters, fallbackSubjectId),
  };
}

export function validateBackupPayload(raw: unknown): {
  valid: boolean;
  backup?: StudyNestBackup;
  error?: string;
  summary?: {
    subjects: number;
    chapters: number;
    plannedSessions: number;
    focusRecords: number;
    routineActivities: number;
  };
} {
  if (!raw || typeof raw !== 'object') {
    return { valid: false, error: 'Backup file must be a JSON object.' };
  }
  const obj = raw as Record<string, unknown>;
  if (obj.app !== 'StudyNest' || !obj.data || typeof obj.data !== 'object') {
    return { valid: false, error: 'This file does not appear to be a valid StudyNest backup.' };
  }
  const data = obj.data as Record<string, unknown>;
  const requiredArrays = ['subjects', 'chapters', 'routineActivities', 'plannedSessions', 'focusRecords'];
  for (const key of requiredArrays) {
    if (!Array.isArray(data[key])) {
      return { valid: false, error: `Backup is missing required array "${key}".` };
    }
  }
  const backup = obj as unknown as StudyNestBackup;
  return {
    valid: true,
    backup,
    summary: {
      subjects: backup.data.subjects.length,
      chapters: backup.data.chapters.length,
      plannedSessions: backup.data.plannedSessions.length,
      focusRecords: backup.data.focusRecords.length,
      routineActivities: backup.data.routineActivities.length,
    },
  };
}

export function arrayToCsv(headers: string[], rows: Array<Array<string | number | boolean | null | undefined>>): string {
  const esc = (v: string | number | boolean | null | undefined): string => {
    const s = v === null || v === undefined ? '' : String(v);
    if (/[",\n\r]/.test(s)) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };
  return [headers.map(esc).join(','), ...rows.map((r) => r.map(esc).join(','))].join('\n');
}

export function triggerFileDownload(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
