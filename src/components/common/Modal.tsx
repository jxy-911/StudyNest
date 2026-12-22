import { useEffect, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
  maxWidthClass?: string;
  footer?: ReactNode;
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  maxWidthClass = 'max-w-xl',
  footer,
}: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={title}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#1B2B44]/40 backdrop-blur-[2px]"
          />
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.98 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className={`relative z-10 flex max-h-[90dvh] w-full flex-col rounded-t-[24px] sm:rounded-[22px] bg-[var(--sn-surface)] border border-[var(--sn-border)] shadow-xl ${maxWidthClass}`}
          >
            <div className="mx-auto mt-2.5 h-1.5 w-10 rounded-full bg-[var(--sn-border)] sm:hidden" />
            <div className="flex items-start justify-between gap-4 border-b border-[var(--sn-border)] px-5 py-4 sm:px-6">
              <div className="min-w-0">
                <h2 className="text-lg font-bold tracking-tight text-[var(--sn-ink)]">{title}</h2>
                {subtitle && (
                  <p className="mt-0.5 text-xs text-[var(--sn-ink-muted)]">{subtitle}</p>
                )}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[var(--sn-ink-muted)] transition-colors hover:bg-[var(--sn-surface-subtle)] hover:text-[var(--sn-ink)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-5 py-4 sm:px-6 sm:py-5">{children}</div>
            {footer && (
              <div className="flex items-center justify-end gap-2.5 border-t border-[var(--sn-border)] px-5 py-3.5 sm:px-6 pb-safe">
                {footer}
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
