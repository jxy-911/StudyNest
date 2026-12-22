import { useState } from 'react';
import { Download } from 'lucide-react';
import { usePWAInstall } from '../../hooks/usePWAInstall';
import { Modal } from './Modal';

export function PWAInstallButton({ compact = false }: { compact?: boolean }) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={`flex items-center justify-center gap-2 rounded-xl bg-[var(--sn-primary)] text-white font-semibold transition-colors hover:bg-[var(--sn-primary-deep)] whitespace-nowrap shrink-0 ${
          compact ? 'h-9 px-3 text-xs' : 'h-10 px-4 text-sm'
        }`}
      >
        <Download className="h-4 w-4" />
        <span>Install App</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={`flex items-center justify-center gap-2 rounded-xl border border-[var(--sn-border)] bg-[var(--sn-surface)] text-[var(--sn-ink)] font-medium transition-colors hover:bg-[var(--sn-surface-subtle)] whitespace-nowrap shrink-0 ${
            compact ? 'h-9 px-3 text-xs' : 'h-10 px-4 text-sm'
          }`}
        >
          <Download className="h-4 w-4 text-[var(--sn-primary)]" />
          <span>Install on iOS</span>
        </button>

        <Modal
          open={showIOSGuide}
          onClose={() => setShowIOSGuide(false)}
          title="Install StudyNest on iPhone / iPad"
          maxWidthClass="max-w-sm"
          footer={
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="h-10 rounded-xl bg-[var(--sn-primary)] px-4 text-sm font-semibold text-white"
            >
              Got it
            </button>
          }
        >
          <ol className="space-y-3 text-sm text-[var(--sn-ink-muted)] leading-relaxed">
            <li>
              1. Tap the <strong className="text-[var(--sn-ink)]">Share</strong> button in Safari&apos;s toolbar.
            </li>
            <li>
              2. Scroll down and tap <strong className="text-[var(--sn-ink)]">Add to Home Screen</strong>.
            </li>
            <li>
              3. Tap <strong className="text-[var(--sn-ink)]">Add</strong> to launch StudyNest offline as a standalone app.
            </li>
          </ol>
        </Modal>
      </>
    );
  }

  return null;
}
