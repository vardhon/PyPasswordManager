import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import type { ToastType } from '../../types';

const iconMap: Record<ToastType, React.ReactNode> = {
  success: <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />,
  error: <AlertCircle className="h-4 w-4 shrink-0 text-red-600 dark:text-red-400" aria-hidden="true" />,
  warning: <AlertCircle className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />,
  info: <Info className="h-4 w-4 shrink-0 text-[#4c6ef5] dark:text-[#7490ff]" aria-hidden="true" />,
};

export function ToastContainer() {
  const { toasts, dismissToast } = useToast();

  if (toasts.length === 0) return null;

  return (
    <div
      className="pointer-events-none fixed right-4 bottom-4 left-4 z-[60] flex flex-col items-stretch gap-2 sm:left-auto sm:w-88 sm:max-w-[calc(100vw-2rem)]"
      aria-live="polite"
      aria-relevant="additions text"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          role={toast.type === 'error' ? 'alert' : 'status'}
          className="animate-toast-in pointer-events-auto flex items-start gap-3 rounded-lg border border-[#e3e6ec] bg-white px-4 py-3 text-left shadow-lg dark:border-[#2a2f3d] dark:bg-[#191d26]"
        >
          <div className="mt-0.5">{iconMap[toast.type]}</div>
          <div className="min-w-0 flex-1">
            <p className="text-[13px] font-medium text-[#111318] dark:text-[#f1f3f5]">
              {toast.title}
            </p>
            {toast.description && (
              <p className="mt-0.5 text-xs leading-relaxed text-[#5c6577] dark:text-[#9aa3b2]">
                {toast.description}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => dismissToast(toast.id)}
            className="-mr-1 -mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded text-[#6c7587] transition-colors hover:bg-[#f1f3f6] hover:text-[#111318] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4c6ef5] dark:text-[#8b95a8] dark:hover:bg-[#232836] dark:hover:text-[#f1f3f5]"
            aria-label="Dismiss notification"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      ))}
    </div>
  );
}
