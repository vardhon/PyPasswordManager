import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AlertCircle, Eye, EyeOff, Loader2, Wand2 } from 'lucide-react';
import type { DecryptedCredential } from '../../types';
import { isValidEmail, normalizeWebsiteUrlForSubmit } from '../../utils/security';
import { PasswordGenerator } from '../generator/PasswordGenerator';
import { Modal } from '../ui/Modal';

export interface CredentialFormValues {
  title: string;
  email: string;
  password: string;
  website_url: string;
  master_password: string;
}

interface CredentialFormModalProps {
  isOpen: boolean;
  mode: 'create' | 'edit';
  initialCredential?: DecryptedCredential | null;
  defaultEmail?: string | null;
  isSubmitting: boolean;
  error: string | null;
  onSubmit: (values: CredentialFormValues) => Promise<void>;
  onClose: () => void;
}

export function CredentialFormModal({
  isOpen,
  mode,
  initialCredential,
  defaultEmail,
  isSubmitting,
  error,
  onSubmit,
  onClose,
}: CredentialFormModalProps) {
  const [title, setTitle] = useState('');
  const [email, setEmail] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [password, setPassword] = useState('');
  const [masterPassword, setMasterPassword] = useState('');

  const [showPassword, setShowPassword] = useState(false);
  const [showMasterPassword, setShowMasterPassword] = useState(false);
  const [showGenerator, setShowGenerator] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<keyof CredentialFormValues, string>>>(
    {}
  );

  const wasOpenRef = useRef(false);

  const clearAllFields = useCallback(() => {
    setTitle('');
    setEmail('');
    setWebsiteUrl('');
    setPassword('');
    setMasterPassword('');
    setShowPassword(false);
    setShowMasterPassword(false);
    setShowGenerator(false);
    setFieldErrors({});
  }, []);

  useEffect(() => {
    if (isOpen && !wasOpenRef.current) {
      if (mode === 'edit' && initialCredential) {
        setTitle(initialCredential.title);
        setEmail(initialCredential.email);
        setWebsiteUrl(initialCredential.website_url);
        setPassword(initialCredential.password);
      } else {
        setTitle('');
        setEmail(defaultEmail || '');
        setWebsiteUrl('');
        setPassword('');
      }
      setMasterPassword('');
      setShowPassword(false);
      setShowMasterPassword(false);
      setShowGenerator(false);
      setFieldErrors({});
    } else if (!isOpen && wasOpenRef.current) {
      clearAllFields();
    }
    wasOpenRef.current = isOpen;
  }, [isOpen, mode, initialCredential, defaultEmail, clearAllFields]);

  const handleClose = useCallback(() => {
    clearAllFields();
    onClose();
  }, [clearAllFields, onClose]);

  const validate = (): { valid: boolean; normalizedUrl: string } => {
    const errors: Partial<Record<keyof CredentialFormValues, string>> = {};
    let normalizedUrl = websiteUrl.trim();

    if (!title.trim()) {
      errors.title = 'Enter a title for this credential.';
    }

    if (!email.trim()) {
      errors.email = 'Enter an email address.';
    } else if (!isValidEmail(email.trim())) {
      errors.email = 'Enter a valid email address.';
    }

    if (!normalizedUrl) {
      errors.website_url = 'Enter a website URL.';
    } else {
      const safe = normalizeWebsiteUrlForSubmit(normalizedUrl);
      if (!safe) {
        errors.website_url = 'Enter a valid http:// or https:// website URL.';
      } else {
        normalizedUrl = safe;
      }
    }

    if (!password) {
      errors.password = 'Enter a password for this credential.';
    }

    if (!masterPassword) {
      errors.master_password = 'Enter your master password to encrypt and save.';
    }

    setFieldErrors(errors);
    return { valid: Object.keys(errors).length === 0, normalizedUrl };
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const { valid, normalizedUrl } = validate();
    if (!valid) return;

    const payload: CredentialFormValues = {
      title: title.trim(),
      email: email.trim(),
      password,
      website_url: normalizedUrl,
      master_password: masterPassword,
    };

    setMasterPassword('');
    setShowMasterPassword(false);
    await onSubmit(payload);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title={mode === 'create' ? 'Add credential' : 'Edit credential'}
      description={
        mode === 'create'
          ? 'Your master password is required to encrypt this entry on the server.'
          : 'Update any field and confirm your master password to re-encrypt and save.'
      }
      maxWidthClass="max-w-lg"
      disableClose={isSubmitting}
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-lg border border-red-300/80 bg-red-50 px-3.5 py-2.5 text-[13px] text-red-800 dark:border-red-500/35 dark:bg-red-500/12 dark:text-red-300"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <div>
          <label
            htmlFor="cred-title"
            className="mb-1.5 block text-[13px] font-medium text-[#2c3340] dark:text-[#d5dce6]"
          >
            Title
          </label>
          <input
            id="cred-title"
            type="text"
            value={title}
            disabled={isSubmitting}
            onChange={(e) => {
              setTitle(e.target.value);
              if (fieldErrors.title) setFieldErrors((p) => ({ ...p, title: undefined }));
            }}
            placeholder="e.g. GitHub"
            className="block h-10 w-full rounded-lg border border-[#d6dbe4] bg-white px-3 text-sm text-[#111318] placeholder-[#8690a2] transition-colors focus:border-[#4c6ef5] focus:outline-none focus:ring-2 focus:ring-[#4c6ef5]/20 disabled:opacity-60 dark:border-[#2a303d] dark:bg-[#0e1015] dark:text-[#f1f3f5] dark:placeholder-[#5f687a] dark:focus:border-[#5b7cfa]"
          />
          {fieldErrors.title && (
            <p className="mt-1 text-xs text-red-600 dark:text-red-400">{fieldErrors.title}</p>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="cred-email"
              className="mb-1.5 block text-[13px] font-medium text-[#2c3340] dark:text-[#d5dce6]"
            >
              Email
            </label>
            <input
              id="cred-email"
              type="email"
              autoComplete="off"
              value={email}
              disabled={isSubmitting}
              onChange={(e) => {
                setEmail(e.target.value);
                if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: undefined }));
              }}
              placeholder="you@example.com"
              className="block h-10 w-full rounded-lg border border-[#d6dbe4] bg-white px-3 text-sm text-[#111318] placeholder-[#8690a2] transition-colors focus:border-[#4c6ef5] focus:outline-none focus:ring-2 focus:ring-[#4c6ef5]/20 disabled:opacity-60 dark:border-[#2a303d] dark:bg-[#0e1015] dark:text-[#f1f3f5] dark:placeholder-[#5f687a] dark:focus:border-[#5b7cfa]"
            />
            {fieldErrors.email && (
              <p className="mt-1 text-xs text-red-600 dark:text-red-400">{fieldErrors.email}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="cred-url"
              className="mb-1.5 block text-[13px] font-medium text-[#2c3340] dark:text-[#d5dce6]"
            >
              Website URL
            </label>
            <input
              id="cred-url"
              type="url"
              autoComplete="off"
              value={websiteUrl}
              disabled={isSubmitting}
              onChange={(e) => {
                setWebsiteUrl(e.target.value);
                if (fieldErrors.website_url) {
                  setFieldErrors((p) => ({ ...p, website_url: undefined }));
                }
              }}
              placeholder="https://github.com"
              className="block h-10 w-full rounded-lg border border-[#d6dbe4] bg-white px-3 text-sm text-[#111318] placeholder-[#8690a2] transition-colors focus:border-[#4c6ef5] focus:outline-none focus:ring-2 focus:ring-[#4c6ef5]/20 disabled:opacity-60 dark:border-[#2a303d] dark:bg-[#0e1015] dark:text-[#f1f3f5] dark:placeholder-[#5f687a] dark:focus:border-[#5b7cfa]"
            />
            {fieldErrors.website_url && (
              <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                {fieldErrors.website_url}
              </p>
            )}
          </div>
        </div>

        {/* Website password + inline generator toggle */}
        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <label
              htmlFor="cred-password"
              className="text-[13px] font-medium text-[#2c3340] dark:text-[#d5dce6]"
            >
              Website password
            </label>
            <button
              type="button"
              onClick={() => setShowGenerator((prev) => !prev)}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#3b5bdb] transition-colors hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4c6ef5] dark:text-[#7c97ff]"
            >
              <Wand2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{showGenerator ? 'Hide generator' : 'Generate password'}</span>
            </button>
          </div>
          <div className="relative">
            <input
              id="cred-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              value={password}
              disabled={isSubmitting}
              onChange={(e) => {
                setPassword(e.target.value);
                if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: undefined }));
              }}
              placeholder="Enter or generate a strong password"
              className="block h-10 w-full rounded-lg border border-[#d6dbe4] bg-white pr-10 pl-3 font-mono text-sm text-[#111318] placeholder-[#8690a2] transition-colors focus:border-[#4c6ef5] focus:outline-none focus:ring-2 focus:ring-[#4c6ef5]/20 disabled:opacity-60 dark:border-[#2a303d] dark:bg-[#0e1015] dark:text-[#f1f3f5] dark:placeholder-[#5f687a] dark:focus:border-[#5b7cfa]"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              className="absolute inset-y-0 right-0 flex w-10 items-center justify-center rounded-r-lg text-[#6c7587] transition-colors hover:text-[#111318] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4c6ef5] dark:text-[#8b95a8] dark:hover:text-[#f1f3f5]"
              aria-label={showPassword ? 'Hide website password' : 'Show website password'}
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
          {fieldErrors.password && (
            <p className="mt-1 text-xs text-red-600 dark:text-red-400">{fieldErrors.password}</p>
          )}

          {showGenerator && (
            <div className="mt-3 rounded-lg border border-[#e3e6ec] bg-[#f7f8fa] p-3.5 dark:border-[#242833] dark:bg-[#0e1015]">
              <PasswordGenerator
                compact
                useButtonLabel="Insert password"
                onUsePassword={(generated) => {
                  setPassword(generated);
                  setShowPassword(true);
                  setShowGenerator(false);
                  if (fieldErrors.password) {
                    setFieldErrors((p) => ({ ...p, password: undefined }));
                  }
                }}
              />
            </div>
          )}
        </div>

        {/* Master password confirmation */}
        <div className="border-t border-[#e3e6ec] pt-4 dark:border-[#242833]">
          <label
            htmlFor="cred-master-password"
            className="mb-1.5 block text-[13px] font-medium text-[#2c3340] dark:text-[#d5dce6]"
          >
            Master password
          </label>
          <div className="relative">
            <input
              id="cred-master-password"
              type={showMasterPassword ? 'text' : 'password'}
              autoComplete="current-password"
              value={masterPassword}
              disabled={isSubmitting}
              onChange={(e) => {
                setMasterPassword(e.target.value);
                if (fieldErrors.master_password) {
                  setFieldErrors((p) => ({ ...p, master_password: undefined }));
                }
              }}
              placeholder="Confirm master password to save"
              className="block h-10 w-full rounded-lg border border-[#d6dbe4] bg-white pr-10 pl-3 text-sm text-[#111318] placeholder-[#8690a2] transition-colors focus:border-[#4c6ef5] focus:outline-none focus:ring-2 focus:ring-[#4c6ef5]/20 disabled:opacity-60 dark:border-[#2a303d] dark:bg-[#0e1015] dark:text-[#f1f3f5] dark:placeholder-[#5f687a] dark:focus:border-[#5b7cfa]"
            />
            <button
              type="button"
              onClick={() => setShowMasterPassword((prev) => !prev)}
              className="absolute inset-y-0 right-0 flex w-10 items-center justify-center rounded-r-lg text-[#6c7587] transition-colors hover:text-[#111318] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4c6ef5] dark:text-[#8b95a8] dark:hover:text-[#f1f3f5]"
              aria-label={showMasterPassword ? 'Hide master password' : 'Show master password'}
            >
              {showMasterPassword ? (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
          {fieldErrors.master_password && (
            <p className="mt-1 text-xs text-red-600 dark:text-red-400">
              {fieldErrors.master_password}
            </p>
          )}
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
            <span>
              {isSubmitting
                ? mode === 'create'
                  ? 'Saving...'
                  : 'Updating...'
                : mode === 'create'
                  ? 'Save credential'
                  : 'Save changes'}
            </span>
          </button>
        </div>
      </form>
    </Modal>
  );
}
