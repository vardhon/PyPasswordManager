import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AlertCircle, Eye, EyeOff, Loader2 } from 'lucide-react';
import { Modal } from '../ui/Modal';

interface MasterPasswordModalProps {
  isOpen: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  isSubmitting: boolean;
  error: string | null;
  onSubmit: (masterPassword: string) => Promise<void>;
  onClose: () => void;
}

export function MasterPasswordModal({
  isOpen,
  title,
  description,
  confirmLabel = 'Unlock credential',
  isSubmitting,
  error,
  onSubmit,
  onClose,
}: MasterPasswordModalProps) {
  const [masterPassword, setMasterPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setMasterPassword('');
      setShowPassword(false);
      setLocalError(null);
      inputRef.current?.focus();
    } else {
      // Ensure sensitive state is cleared immediately on close
      setMasterPassword('');
      setShowPassword(false);
      setLocalError(null);
    }
  }, [isOpen]);

  const handleClose = useCallback(() => {
    setMasterPassword('');
    setShowPassword(false);
    setLocalError(null);
    onClose();
  }, [onClose]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLocalError(null);

    if (!masterPassword) {
      setLocalError('Enter your master password to continue.');
      return;
    }

    const value = masterPassword;
    setMasterPassword('');
    setShowPassword(false);
    await onSubmit(value);
  };

  const displayedError = localError || error;

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title={title}
      description={description}
      disableClose={isSubmitting}
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {displayedError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-lg border border-red-300/80 bg-red-50 px-3.5 py-2.5 text-[13px] text-red-800 dark:border-red-500/35 dark:bg-red-500/12 dark:text-red-300"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{displayedError}</span>
          </div>
        )}

        <div>
          <label
            htmlFor="modal-master-password"
            className="mb-1.5 block text-[13px] font-medium text-[#2c3340] dark:text-[#d5dce6]"
          >
            Master password
          </label>
          <div className="relative">
            <input
              ref={inputRef}
              id="modal-master-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              value={masterPassword}
              disabled={isSubmitting}
              onChange={(e) => {
                setMasterPassword(e.target.value);
                if (localError) setLocalError(null);
              }}
              placeholder="Enter master password"
              className="block h-10 w-full rounded-lg border border-[#d6dbe4] bg-white pr-10 pl-3 text-sm text-[#111318] placeholder-[#8690a2] transition-colors focus:border-[#4c6ef5] focus:outline-none focus:ring-2 focus:ring-[#4c6ef5]/20 disabled:cursor-not-allowed disabled:opacity-60 dark:border-[#2a303d] dark:bg-[#0e1015] dark:text-[#f1f3f5] dark:placeholder-[#5f687a] dark:focus:border-[#5b7cfa] dark:focus:ring-[#5b7cfa]/20"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              className="absolute inset-y-0 right-0 flex w-10 items-center justify-center rounded-r-lg text-[#6c7587] transition-colors hover:text-[#111318] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4c6ef5] dark:text-[#8b95a8] dark:hover:text-[#f1f3f5]"
              aria-label={showPassword ? 'Hide master password' : 'Show master password'}
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-1">
          <button
            type="button"
            onClick={handleClose}
            disabled={isSubmitting}
            className="inline-flex h-9 items-center justify-center rounded-lg border border-[#d6dbe4] bg-white px-4 text-sm font-medium text-[#111318] transition-colors hover:bg-[#f4f5f7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4c6ef5] disabled:opacity-50 dark:border-[#2a303d] dark:bg-[#15181f] dark:text-[#f1f3f5] dark:hover:bg-[#1c202a]"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex h-9 items-center justify-center gap-2 rounded-lg bg-[#4c6ef5] px-4 text-sm font-medium text-white transition-colors hover:bg-[#3b5bdb] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4c6ef5] disabled:opacity-60 dark:bg-[#5b7cfa] dark:hover:bg-[#4c6ef5]"
          >
            {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            <span>{isSubmitting ? 'Decrypting...' : confirmLabel}</span>
          </button>
        </div>
      </form>
    </Modal>
  );
}
