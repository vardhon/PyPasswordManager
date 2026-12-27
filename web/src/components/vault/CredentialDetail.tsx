import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  Lock,
  Pencil,
  Trash2,
} from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import type { CredentialSummary, DecryptedCredential } from '../../types';
import { copyToClipboard, formatDisplayHost, getSafeHttpUrl } from '../../utils/security';
import { SiteAvatar } from '../ui/SiteAvatar';

const AUTO_HIDE_SECONDS = 30;

interface CredentialDetailProps {
  credential: CredentialSummary | null;
  decryptedCredential: DecryptedCredential | null;
  isPasswordVisible: boolean;
  onHidePassword: () => void;
  onRequestDecrypt: (intent: 'reveal' | 'copy' | 'edit') => void;
  onDelete: () => void;
  onBack?: () => void;
  onAddNew: () => void;
}

export function CredentialDetail({
  credential,
  decryptedCredential,
  isPasswordVisible,
  onHidePassword,
  onRequestDecrypt,
  onDelete,
  onBack,
  onAddNew,
}: CredentialDetailProps) {
  const toast = useToast();
  const [copiedField, setCopiedField] = useState<'email' | 'url' | 'password' | null>(null);
  const [remainingSeconds, setRemainingSeconds] = useState<number>(AUTO_HIDE_SECONDS);

  // Reset copied visual feedback
  useEffect(() => {
    if (!copiedField) return;
    const timer = window.setTimeout(() => setCopiedField(null), 1800);
    return () => window.clearTimeout(timer);
  }, [copiedField]);

  // Automatically hide revealed password after 30 seconds
  useEffect(() => {
    if (!isPasswordVisible || !decryptedCredential) {
      setRemainingSeconds(AUTO_HIDE_SECONDS);
      return;
    }

    const expiresAt = Date.now() + AUTO_HIDE_SECONDS * 1000;
    setRemainingSeconds(AUTO_HIDE_SECONDS);

    const interval = window.setInterval(() => {
      const left = Math.max(0, Math.ceil((expiresAt - Date.now()) / 1000));
      setRemainingSeconds(left);
      if (left <= 0) {
        window.clearInterval(interval);
        onHidePassword();
      }
    }, 250);

    return () => window.clearInterval(interval);
  }, [isPasswordVisible, decryptedCredential, onHidePassword]);

  if (!credential) {
    return (
      <section
        aria-label="Credential details"
        className="flex h-full flex-1 flex-col items-center justify-center bg-[#fafbfc] px-6 text-center dark:bg-[#0e1015]"
      >
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl border border-[#e3e6ec] bg-white text-[#6c7587] dark:border-[#242833] dark:bg-[#15181f] dark:text-[#7f889c]">
          <Lock className="h-5 w-5" aria-hidden="true" />
        </div>
        <h2 className="text-[15px] font-medium text-[#111318] dark:text-[#f1f3f5]">
          Select a credential
        </h2>
        <p className="mt-1 max-w-xs text-[13px] leading-relaxed text-[#5c6577] dark:text-[#9aa3b2]">
          Choose an item from the list to view its details, decrypt the password, or make updates.
        </p>
        <button
          type="button"
          onClick={onAddNew}
          className="mt-5 inline-flex h-9 items-center rounded-lg border border-[#d6dbe4] bg-white px-4 text-xs font-medium text-[#111318] transition-colors hover:bg-[#f4f5f7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4c6ef5] dark:border-[#2a303d] dark:bg-[#15181f] dark:text-[#f1f3f5] dark:hover:bg-[#1c202a]"
        >
          Add a new credential
        </button>
      </section>
    );
  }

  const safeUrl = getSafeHttpUrl(credential.website_url);
  const displayHost = formatDisplayHost(credential.website_url);
  const hasDecryptedMatch =
    decryptedCredential !== null && decryptedCredential.id === credential.id;

  const handleCopy = async (field: 'email' | 'url' | 'password', value: string) => {
    const ok = await copyToClipboard(value);
    if (ok) {
      setCopiedField(field);
      const label =
        field === 'email' ? 'Email' : field === 'url' ? 'Website URL' : 'Password';
      toast.success(`${label} copied to clipboard`);
    } else {
      toast.error('Copy failed', 'Your browser blocked clipboard access.');
    }
  };

  const handlePasswordCopyClick = () => {
    if (isPasswordVisible && hasDecryptedMatch && decryptedCredential) {
      void handleCopy('password', decryptedCredential.password);
    } else {
      onRequestDecrypt('copy');
    }
  };

  const handleRevealClick = () => {
    if (isPasswordVisible && hasDecryptedMatch) {
      onHidePassword();
    } else {
      onRequestDecrypt('reveal');
    }
  };

  const handleEditClick = () => {
    onRequestDecrypt('edit');
  };

  return (
    <section
      aria-label="Credential details"
      className="vault-scroll flex h-full min-h-0 flex-1 flex-col overflow-y-auto bg-[#fafbfc] dark:bg-[#0e1015]"
    >
      {/* Mobile back header */}
      {onBack && (
        <div className="flex shrink-0 items-center gap-2 border-b border-[#e3e6ec] bg-white px-4 py-3 lg:hidden dark:border-[#1f232d] dark:bg-[#111318]">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg px-2 text-sm font-medium text-[#4d5666] transition-colors hover:bg-[#f1f3f6] hover:text-[#111318] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4c6ef5] dark:text-[#b4bccb] dark:hover:bg-[#1c202a] dark:hover:text-[#f1f3f5]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to vault</span>
          </button>
        </div>
      )}

      <div className="animate-fade-in mx-auto w-full max-w-2xl px-5 py-7 sm:px-8 sm:py-10">
        {/* Header block */}
        <div className="flex flex-col gap-4 border-b border-[#e3e6ec] pb-6 sm:flex-row sm:items-start sm:justify-between dark:border-[#222631]">
          <div className="flex min-w-0 items-start gap-4">
            <SiteAvatar title={credential.title || displayHost} size="lg" />
            <div className="min-w-0">
              <h1 className="truncate text-xl font-semibold tracking-tight text-[#111318] dark:text-[#f1f3f5]">
                {credential.title}
              </h1>
              <p className="mt-1 truncate text-[13px] text-[#5c6577] dark:text-[#9aa3b2]">
                {displayHost}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={handleEditClick}
              className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#d6dbe4] bg-white px-3.5 text-[13px] font-medium text-[#111318] transition-colors hover:bg-[#f4f5f7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4c6ef5] dark:border-[#2a303d] dark:bg-[#15181f] dark:text-[#f1f3f5] dark:hover:bg-[#1c202a]"
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Edit</span>
            </button>
            <button
              type="button"
              onClick={onDelete}
              className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg border border-red-200 bg-white px-3.5 text-[13px] font-medium text-red-600 transition-colors hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 dark:border-red-500/30 dark:bg-[#15181f] dark:text-red-400 dark:hover:bg-red-500/12"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Delete</span>
            </button>
          </div>
        </div>

        {/* Fields */}
        <div className="mt-6 overflow-hidden rounded-xl border border-[#e3e6ec] bg-white dark:border-[#242833] dark:bg-[#13161d]">
          {/* Email row */}
          <div className="flex items-center justify-between gap-4 border-b border-[#eceff4] px-5 py-4 dark:border-[#1f232e]">
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-[#6c7587] dark:text-[#8b95a8]">Email</p>
              <p className="mt-1 truncate text-[14.5px] text-[#111318] select-all dark:text-[#f1f3f5]">
                {credential.email}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                void handleCopy('email', credential.email);
              }}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[#5c6577] transition-colors hover:bg-[#f1f3f6] hover:text-[#111318] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4c6ef5] dark:text-[#9aa3b2] dark:hover:bg-[#1f2430] dark:hover:text-[#f1f3f5]"
              aria-label="Copy email address"
              title="Copy email"
            >
              {copiedField === 'email' ? (
                <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              ) : (
                <Copy className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>

          {/* Password row */}
          <div className="border-b border-[#eceff4] px-5 py-4 dark:border-[#1f232e]">
            <div className="flex items-center justify-between gap-4">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="text-xs font-medium text-[#6c7587] dark:text-[#8b95a8]">
                    Password
                  </p>
                  {isPasswordVisible && hasDecryptedMatch && (
                    <span className="font-mono text-[11px] tabular-nums text-[#4c6ef5] dark:text-[#7c97ff]">
                      · hides in {remainingSeconds}s
                    </span>
                  )}
                </div>

                {isPasswordVisible && hasDecryptedMatch && decryptedCredential ? (
                  <p className="mt-1 break-all font-mono text-[14.5px] leading-relaxed tracking-wide text-[#111318] select-all dark:text-[#f1f3f5]">
                    {decryptedCredential.password}
                  </p>
                ) : (
                  <p
                    className="mt-1 font-mono text-[15px] tracking-[0.2em] text-[#4d5666] dark:text-[#9aa3b2]"
                    aria-label="Password is hidden"
                  >
                    ••••••••••••
                  </p>
                )}
              </div>

              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={handleRevealClick}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#5c6577] transition-colors hover:bg-[#f1f3f6] hover:text-[#111318] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4c6ef5] dark:text-[#9aa3b2] dark:hover:bg-[#1f2430] dark:hover:text-[#f1f3f5]"
                  aria-label={
                    isPasswordVisible && hasDecryptedMatch ? 'Hide password' : 'Reveal password'
                  }
                  title={
                    isPasswordVisible && hasDecryptedMatch
                      ? 'Hide and clear password'
                      : 'Decrypt and show password'
                  }
                >
                  {isPasswordVisible && hasDecryptedMatch ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={handlePasswordCopyClick}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#5c6577] transition-colors hover:bg-[#f1f3f6] hover:text-[#111318] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4c6ef5] dark:text-[#9aa3b2] dark:hover:bg-[#1f2430] dark:hover:text-[#f1f3f5]"
                  aria-label="Copy password"
                  title={
                    isPasswordVisible && hasDecryptedMatch
                      ? 'Copy password'
                      : 'Decrypt and copy password'
                  }
                >
                  {copiedField === 'password' ? (
                    <Check
                      className="h-4 w-4 text-emerald-600 dark:text-emerald-400"
                      aria-hidden="true"
                    />
                  ) : (
                    <Copy className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            {!(isPasswordVisible && hasDecryptedMatch) && (
              <p className="mt-2.5 text-xs text-[#6c7587] dark:text-[#7f889c]">
                Encrypted on the server. Confirm your master password to reveal, copy, or edit it.
              </p>
            )}
          </div>

          {/* Website URL row */}
          <div className="flex items-center justify-between gap-4 px-5 py-4">
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-[#6c7587] dark:text-[#8b95a8]">Website</p>
              {safeUrl ? (
                <a
                  href={safeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1 inline-flex max-w-full items-center gap-1.5 truncate text-[14.5px] text-[#3b5bdb] underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4c6ef5] dark:text-[#7c97ff]"
                >
                  <span className="truncate">{credential.website_url}</span>
                </a>
              ) : (
                <p className="mt-1 truncate text-[14.5px] text-[#5c6577] dark:text-[#9aa3b2]">
                  {credential.website_url || 'Not provided'}
                </p>
              )}
            </div>

            <div className="flex shrink-0 items-center gap-1">
              {credential.website_url && (
                <button
                  type="button"
                  onClick={() => {
                    void handleCopy('url', credential.website_url);
                  }}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#5c6577] transition-colors hover:bg-[#f1f3f6] hover:text-[#111318] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4c6ef5] dark:text-[#9aa3b2] dark:hover:bg-[#1f2430] dark:hover:text-[#f1f3f5]"
                  aria-label="Copy website URL"
                  title="Copy URL"
                >
                  {copiedField === 'url' ? (
                    <Check
                      className="h-4 w-4 text-emerald-600 dark:text-emerald-400"
                      aria-hidden="true"
                    />
                  ) : (
                    <Copy className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              )}
              {safeUrl && (
                <a
                  href={safeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#5c6577] transition-colors hover:bg-[#f1f3f6] hover:text-[#111318] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4c6ef5] dark:text-[#9aa3b2] dark:hover:bg-[#1f2430] dark:hover:text-[#f1f3f5]"
                  aria-label="Open website in new tab"
                  title="Open website"
                >
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                </a>
              )}
            </div>
          </div>
        </div>

        {/* Quiet reminder only while plaintext is actively revealed in memory */}
        {isPasswordVisible && hasDecryptedMatch && (
          <div className="mt-4 flex items-center justify-between gap-3 px-1 text-xs text-[#6c7587] dark:text-[#7f889c]">
            <span>Decrypted in memory until hidden.</span>
            <button
              type="button"
              onClick={onHidePassword}
              className="font-medium text-[#4d5666] underline-offset-4 hover:underline dark:text-[#9aa3b2]"
            >
              Hide now
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
