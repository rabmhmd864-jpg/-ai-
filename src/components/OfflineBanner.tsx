import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/usePWAInstall';

export function OfflineBanner() {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-[#FFF4E0] border border-[#FCD38D] text-[#8A4F00] text-xs font-bold shadow-lg flex items-center gap-2 whitespace-nowrap"
    >
      <WifiOff className="w-4 h-4 shrink-0" />
      <span>أنت غير متصل — تعمل البيانات المحفوظة محلياً</span>
    </div>
  );
}
