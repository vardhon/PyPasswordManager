import { AlertCircle, Loader2, Trash2 } from 'lucide-react';
import { Modal } from '../ui/Modal';

interface ConfirmDeleteModalProps {
  isOpen: boolean;
  credentialTitle: string;
  isDeleting: boolean;
  error: string | null;
  onConfirm: () => Promise<void>;
  onClose: () => void;
}

export function ConfirmDeleteModal({
  isOpen,
  credentialTitle,
  isDeleting,
  error,
  onConfirm,
  onClose,
}: ConfirmDeleteModalProps) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Delete credential"
      description="This action cannot be undone. The credential will be permanently removed from your vault."
      disableClose={isDeleting}
    >
      <div className="space-y-4">
        {error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-lg border border-red-300/80 bg-red-50 px-3.5 py-2.5 text-[13px] text-red-800 dark:border-red-500/35 dark:bg-red-500/12 dark:text-red-300"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <p className="rounded-lg border border-[#e3e6ec] bg-[#f7f8fa] px-3.5 py-2.5 text-[13.5px] text-[#111318] dark:border-[#242833] dark:bg-[#0e1015] dark:text-[#e6e9ef]">
          Remove <span className="font-semibold">{credentialTitle}</span>?
        </p>

        <div className="flex items-center justify-end gap-2.5 pt-1">
          <button
            type="button"
            onClick={onClose}
            disabled={isDeleting}
            className="inline-flex h-9 items-center justify-center rounded-lg border border-[#d6dbe4] bg-white px-4 text-sm font-medium text-[#111318] transition-colors hover:bg-[#f4f5f7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4c6ef5] disabled:opacity-50 dark:border-[#2a303d] dark:bg-[#15181f] dark:text-[#f1f3f5] dark:hover:bg-[#1c202a]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              void onConfirm();
            }}
            disabled={isDeleting}
            className="inline-flex h-9 items-center justify-center gap-2 rounded-lg bg-red-600 px-4 text-sm font-medium text-white transition-colors hover:bg-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 disabled:opacity-60"
          >
            {isDeleting ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Trash2 className="h-4 w-4" aria-hidden="true" />
            )}
            <span>{isDeleting ? 'Deleting...' : 'Delete'}</span>
          </button>
        </div>
      </div>
    </Modal>
  );
}
