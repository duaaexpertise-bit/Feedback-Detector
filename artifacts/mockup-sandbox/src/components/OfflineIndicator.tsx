import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { WifiOff } from 'lucide-react';
import { useEffect } from 'react';
import { toast } from 'sonner';

export default function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  useEffect(() => {
    if (!isOnline) {
      toast.error('You are offline. Some features may not work.', {
        id: 'offline',
        duration: Infinity,
      });
    } else {
      toast.dismiss('offline');
      toast.success('You are back online!', { id: 'online' });
    }
  }, [isOnline]);

  if (isOnline) return null;

  return (
    <div className="fixed bottom-4 right-4 bg-red-600 text-white px-4 py-2 rounded-lg shadow-lg flex items-center gap-2 z-50">
      <WifiOff className="h-4 w-4" />
      <span className="text-sm font-medium">You are offline</span>
    </div>
  );
}
