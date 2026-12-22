import { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { Modal } from '../../components/common/Modal';
import { AVAILABLE_SUBJECT_ICONS, SubjectIcon } from '../../components/common/SubjectIcon';
import { makeId } from '../../database/repository';
import type { Subject } from '../../types/models';

const ACCENT_PRESETS = [
  { key: 'soft-blue', label: 'Soft blue', hex: '#4387E8', soft: '#EBF3FF' },
  { key: 'indigo', label: 'Indigo', hex: '#5B6BE1', soft: '#EEF0FD' },
  { key: 'sky-blue', label: 'Sky blue', hex: '#2B93D1', soft: '#E9F5FC' },
  { key: 'soft-violet', label: 'Soft violet', hex: '#7D63CE', soft: '#F2EEFB' },
  { key: 'soft-green', label: 'Soft green', hex: '#4F9A75', soft: '#ECF6F1' },
  { key: 'warm-peach', label: 'Warm peach', hex: '#C97B55', soft: '#FBF1EC' },
  { key: 'rose', label: 'Rose', hex: '#C16278', soft: '#FAEEF1' },
  { key: 'teal', label: 'Teal', hex: '#2E8E87', soft: '#EBF6F5' },
  { key: 'cyan', label: 'Cyan', hex: '#2D8CA8', soft: '#EAF5F9' },
  { key: 'muted-amber', label: 'Muted amber', hex: '#B8873D', soft: '#FBF4E8' },
  { key: 'gentle-sage', label: 'Gentle sage', hex: '#5F8C6F', soft: '#EEF5F0' },
  { key: 'cool-blue-grey', label: 'Blue grey', hex: '#546E8A', soft: '#EEF2F6' },
];

interface SubjectModalProps {
  open: boolean;
  onClose: () => void;
  initialSubject: Subject | null;
  existingSubjects: Subject[];
  onSave: (subject: Subject) => Promise<void>;
  onDelete?: (subjectId: string) => Promise<void>;
}

export function SubjectModal({
  open,
  onClose,
  initialSubject,
  existingSubjects,
  onSave,
  onDelete,
}: SubjectModalProps) {
  const [name, setName] = useState('');
  const [bengaliName, setBengaliName] = useState('');
  const [icon, setIcon] = useState('BookOpen');
  const [accentKey, setAccentKey] = useState('soft-blue');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (initialSubject) {
      setName(initialSubject.name);
      setBengaliName(initialSubject.bengaliName);
      setIcon(initialSubject.icon);
      setAccentKey(initialSubject.accentKey);
    } else {
      setName('');
      setBengaliName('');
      setIcon('BookOpen');
      setAccentKey('soft-blue');
    }
    setError(null);
  }, [open, initialSubject]);

  const handleSave = async () => {
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Please enter a subject name.');
      return;
    }
    const duplicate = existingSubjects.find(
      (s) =>
        s.name.trim().toLowerCase() === trimmed.toLowerCase() &&
        s.id !== initialSubject?.id
    );
    if (duplicate) {
      setError(`A subject named "${duplicate.name}" already exists.`);
      return;
    }

    const preset = ACCENT_PRESETS.find((p) => p.key === accentKey) ?? ACCENT_PRESETS[0];
    setSaving(true);
    try {
      await onSave({
        id: initialSubject?.id ?? makeId('subj'),
        name: trimmed,
        bengaliName: bengaliName.trim(),
        icon,
        accentKey: preset.key,
        accentHex: preset.hex,
        accentSoftHex: preset.soft,
        displayOrder: initialSubject?.displayOrder ?? existingSubjects.length + 1,
        createdAt: initialSubject?.createdAt ?? new Date().toISOString(),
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
      title={initialSubject ? 'Edit Subject' : 'Add Subject'}
      maxWidthClass="max-w-lg"
      footer={
        <div className="flex w-full items-center justify-between gap-2">
          <div>
            {initialSubject && onDelete && (
              <button
                type="button"
                onClick={async () => {
                  await onDelete(initialSubject.id);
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
              {saving ? 'Saving…' : 'Save Subject'}
            </button>
          </div>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="space-y-1.5">
          <label htmlFor="subj-name" className="block text-xs font-medium text-[var(--sn-ink-muted)]">
            Subject name (English)
          </label>
          <input
            id="subj-name"
            type="text"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setError(null);
            }}
            placeholder="e.g., Physics"
            className="h-10 w-full rounded-xl border border-[var(--sn-border)] bg-[var(--sn-surface)] px-3.5 text-sm text-[var(--sn-ink)]"
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="subj-bn" className="block text-xs font-medium text-[var(--sn-ink-muted)]">
            Bengali display name (optional)
          </label>
          <input
            id="subj-bn"
            type="text"
            value={bengaliName}
            onChange={(e) => setBengaliName(e.target.value)}
            placeholder="যেমন: পদার্থবিজ্ঞান"
            className="font-bn h-10 w-full rounded-xl border border-[var(--sn-border)] bg-[var(--sn-surface)] px-3.5 text-sm text-[var(--sn-ink)]"
          />
        </div>

        <div className="space-y-1.5">
          <span className="block text-xs font-medium text-[var(--sn-ink-muted)]">Icon</span>
          <div className="flex flex-wrap gap-1.5">
            {AVAILABLE_SUBJECT_ICONS.map((key) => {
              const active = key === icon;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setIcon(key)}
                  aria-label={`Choose ${key} icon`}
                  className={`flex h-10 w-10 items-center justify-center rounded-xl border transition-colors ${
                    active
                      ? 'border-[var(--sn-primary)] bg-[var(--sn-primary-soft)] text-[var(--sn-primary-deep)]'
                      : 'border-[var(--sn-border)] text-[var(--sn-ink-muted)] hover:text-[var(--sn-ink)]'
                  }`}
                >
                  <SubjectIcon name={key} className="h-5 w-5" />
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-1.5">
          <span className="block text-xs font-medium text-[var(--sn-ink-muted)]">Soft accent color</span>
          <div className="flex flex-wrap gap-2">
            {ACCENT_PRESETS.map((p) => {
              const active = p.key === accentKey;
              return (
                <button
                  key={p.key}
                  type="button"
                  onClick={() => setAccentKey(p.key)}
                  title={p.label}
                  aria-label={p.label}
                  className={`h-8 w-8 rounded-full border-2 transition-transform ${
                    active ? 'scale-110 border-[var(--sn-ink)]' : 'border-transparent'
                  }`}
                  style={{ backgroundColor: p.hex }}
                />
              );
            })}
          </div>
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
