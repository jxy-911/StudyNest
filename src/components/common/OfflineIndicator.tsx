import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-20 left-4 z-40 flex items-center gap-2 rounded-xl border border-[#E6B86A] bg-[#FDF5E6] px-3 py-1.5 text-xs font-medium text-[#8C6119] shadow-sm md:bottom-4 dark:bg-[#362B1A] dark:text-[#E6B86A] dark:border-[#5C4624]"
    >
      <WifiOff className="h-3.5 w-3.5" />
      <span>Offline mode — local data active</span>
    </div>
  );
}
