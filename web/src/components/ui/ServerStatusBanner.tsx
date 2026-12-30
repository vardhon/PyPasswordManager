import { AlertTriangle, Loader2, RefreshCw } from 'lucide-react';
import type { ServerStatus } from '../../types';

interface ServerStatusBannerProps {
  status: ServerStatus;
  error: string | null;
  onRetry: () => void;
}

export function ServerStatusBanner({ status, error, onRetry }: ServerStatusBannerProps) {
  if (status === 'ready') {
    return null;
  }

  if (status === 'checking' || status === 'waking') {
    return (
      <div
        role="status"
        className="flex items-start gap-3 rounded-lg border border-[#e3e6ec] bg-white px-4 py-3 text-[13px] text-[#4d5666] dark:border-[#242833] dark:bg-[#15181f] dark:text-[#c0c8d6]"
      >
        <Loader2
          className="mt-0.5 h-4 w-4 shrink-0 animate-spin text-[#4c6ef5] dark:text-[#5b7cfa]"
          aria-hidden="true"
        />
        <div className="min-w-0 flex-1">
          <p className="font-medium text-[#111318] dark:text-[#f1f3f5]">
            {status === 'waking' ? 'Server is waking up' : 'Connecting to server'}
          </p>
          <p className="mt-0.5 text-xs leading-relaxed text-[#5c6577] dark:text-[#9aa3b2]">
            {status === 'waking'
              ? 'The server may be waking up from inactivity. We are automatically retrying the connection. This can take up to two minutes.'
              : 'Checking backend availability.'}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      role="alert"
      className="flex items-start gap-3 rounded-lg border border-amber-300/70 bg-amber-50 px-4 py-3 text-[13px] text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200"
    >
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <p className="font-medium">Unable to reach server</p>
        <p className="mt-0.5 text-xs leading-relaxed opacity-90">
          {error || 'The backend did not respond in time. Please try again.'}
        </p>
        <button
          type="button"
          onClick={onRetry}
          className="mt-2.5 inline-flex items-center gap-1.5 rounded-md border border-amber-400/70 bg-white px-2.5 py-1.5 text-xs font-medium text-amber-900 transition-colors hover:bg-amber-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 dark:border-amber-500/40 dark:bg-[#1a1814] dark:text-amber-200 dark:hover:bg-amber-500/20"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          Retry connection
        </button>
      </div>
    </div>
  );
}
