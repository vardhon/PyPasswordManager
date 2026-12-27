import React, { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  maxWidthClass?: string;
  disableClose?: boolean;
}

export function Modal({
  isOpen,
  onClose,
  title,
  description,
  children,
  maxWidthClass = 'max-w-md',
  disableClose = false,
}: ModalProps) {
  const titleId = useId();
  const descId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);

  // Keep latest callbacks/flags in refs so the open/close lifecycle effect
  // never re-runs (or steals focus via cleanup) during normal typing re-renders.
  const onCloseRef = useRef(onClose);
  const disableCloseRef = useRef(disableClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    disableCloseRef.current = disableClose;
  }, [disableClose]);

  useEffect(() => {
    if (!isOpen) return;

    const previouslyFocused = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !disableCloseRef.current) {
        event.preventDefault();
        onCloseRef.current();
      }
    };

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;
      previouslyFocused?.focus?.();
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={description ? descId : undefined}
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-[#0c0d10]/65 backdrop-blur-[2px] transition-opacity"
        onClick={() => {
          if (!disableCloseRef.current) onCloseRef.current();
        }}
        aria-hidden="true"
      />

      {/* Dialog panel */}
      <div
        ref={dialogRef}
        className={`animate-modal-in relative z-10 flex max-h-[calc(100vh-2rem)] w-full flex-col overflow-hidden rounded-xl border border-[#e3e6ec] bg-white shadow-xl dark:border-[#242833] dark:bg-[#15181f] ${maxWidthClass}`}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#e3e6ec] px-5 py-4 dark:border-[#242833]">
          <div className="min-w-0">
            <h2
              id={titleId}
              className="text-base font-semibold tracking-tight text-[#111318] dark:text-[#f1f3f5]"
            >
              {title}
            </h2>
            {description && (
              <p
                id={descId}
                className="mt-1 text-[13px] leading-relaxed text-[#5c6577] dark:text-[#9aa3b2]"
              >
                {description}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => onCloseRef.current()}
            disabled={disableClose}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#6c7587] transition-colors hover:bg-[#f1f3f6] hover:text-[#111318] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4c6ef5] disabled:cursor-not-allowed disabled:opacity-40 dark:text-[#9aa3b2] dark:hover:bg-[#1f2430] dark:hover:text-[#f1f3f5]"
            aria-label="Close dialog"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="vault-scroll overflow-y-auto px-5 py-5">{children}</div>
      </div>
    </div>
  );
}
