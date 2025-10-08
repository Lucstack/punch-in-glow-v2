import { RefreshCw } from "lucide-react";
import { useState, useEffect } from "react";

export const SyncIndicator = () => {
  const [lastSync, setLastSync] = useState<Date>(new Date());
  const [timeAgo, setTimeAgo] = useState("just now");

  useEffect(() => {
    const interval = setInterval(() => {
      const seconds = Math.floor((new Date().getTime() - lastSync.getTime()) / 1000);
      
      if (seconds < 60) {
        setTimeAgo(seconds === 0 ? "just now" : `${seconds}s ago`);
      } else {
        const minutes = Math.floor(seconds / 60);
        setTimeAgo(`${minutes}m ago`);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [lastSync]);

  return (
    <div className="flex items-center gap-2 text-sm text-muted-foreground">
      <RefreshCw className="h-4 w-4" />
      <span>Synced {timeAgo}</span>
    </div>
  );
};
