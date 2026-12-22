import { Modal } from './Modal';

interface ConfirmDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  confirmLabel?: string;
  destructive?: boolean;
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = 'Confirm',
  destructive = false,
}: ConfirmDialogProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      maxWidthClass="max-w-md"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="h-10 rounded-xl border border-[var(--sn-border)] bg-[var(--sn-surface)] px-4 text-sm font-medium text-[var(--sn-ink)] hover:bg-[var(--sn-surface-subtle)]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirm();
              onClose();
            }}
            className={`h-10 rounded-xl px-4 text-sm font-semibold text-white transition-opacity hover:opacity-90 ${
              destructive ? 'bg-[#C75C5C]' : 'bg-[var(--sn-primary)]'
            }`}
          >
            {confirmLabel}
          </button>
        </>
      }
    >
      <p className="text-sm leading-relaxed text-[var(--sn-ink-muted)]">{description}</p>
    </Modal>
  );
}
