import React, { useState } from 'react';
import {
  AlertCircle,
  Eye,
  EyeOff,
  Loader2,
  Moon,
  Sun,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useToast } from '../../context/ToastContext';
import { ApiError } from '../../services/api';
import { isValidEmail } from '../../utils/security';
import { BrandMark } from '../ui/BrandMark';
import { ServerStatusBanner } from '../ui/ServerStatusBanner';

type AuthMode = 'login' | 'signup';

export function AuthScreen() {
  const {
    login,
    signup,
    authNotice,
    clearAuthNotice,
    serverStatus,
    serverError,
    retryHealthCheck,
  } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const toast = useToast();

  const [mode, setMode] = useState<AuthMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{
    email?: string;
    password?: string;
    confirmPassword?: string;
  }>({});

  const resetPasswords = () => {
    setPassword('');
    setConfirmPassword('');
    setShowPassword(false);
    setShowConfirmPassword(false);
  };

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setFormError(null);
    setFieldErrors({});
    clearAuthNotice();
    resetPasswords();
  };

  const validate = (): boolean => {
    const errors: {
      email?: string;
      password?: string;
      confirmPassword?: string;
    } = {};

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      errors.email = 'Enter your email address.';
    } else if (!isValidEmail(trimmedEmail)) {
      errors.email = 'Enter a valid email address.';
    }

    if (!password) {
      errors.password = 'Enter your master password.';
    } else if (mode === 'signup' && password.length < 8) {
      errors.password = 'Use at least 8 characters for your master password.';
    }

    if (mode === 'signup') {
      if (!confirmPassword) {
        errors.confirmPassword = 'Confirm your master password.';
      } else if (password !== confirmPassword) {
        errors.confirmPassword = 'Passwords do not match.';
      }
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (serverStatus !== 'ready' || isSubmitting) {
        return;
    }
    setFormError(null);
    clearAuthNotice();

    if (!validate()) {
      return;
    }

    setIsSubmitting(true);
    try {
      if (mode === 'login') {
        await login(email, password);
        toast.success('Vault unlocked', 'Signed in successfully.');
      } else {
        await signup(email, password);
        toast.success('Account created', 'Your vault is ready to use.');
      }
      resetPasswords();
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.kind === 'invalid_credentials') {
          setFormError('Invalid email address or master password.');
        } else if (err.kind === 'conflict') {
          setFormError('An account with this email address already exists. Try signing in.');
        } else {
          setFormError(err.message);
        }
      } else {
        setFormError('Something went wrong. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#f4f5f7] text-[#111318] transition-colors dark:bg-[#0c0d10] dark:text-[#f1f3f5]">
      {/* Top minimal bar */}
      <header className="flex items-center justify-between gap-4 px-5 py-4 sm:px-8">
        <BrandMark />
        <button
          type="button"
          onClick={toggleTheme}
          className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#e3e6ec] bg-white px-3 text-xs font-medium text-[#4d5666] transition-colors hover:bg-[#f1f3f6] hover:text-[#111318] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4c6ef5] dark:border-[#242833] dark:bg-[#15181f] dark:text-[#b4bccb] dark:hover:bg-[#1c202a] dark:hover:text-[#f1f3f5]"
          aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
        >
          {theme === 'dark' ? (
            <>
              <Sun className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="whitespace-nowrap">Light</span>
            </>
          ) : (
            <>
              <Moon className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="whitespace-nowrap">Dark</span>
            </>
          )}
        </button>
      </header>

      {/* Main centered authentication workspace */}
      <main className="flex flex-1 flex-col items-center justify-center px-4 pt-4 pb-12 sm:px-6">
        <div className="animate-fade-in w-full max-w-[416px] space-y-4">
          <ServerStatusBanner
            status={serverStatus}
            error={serverError}
            onRetry={() => {
              void retryHealthCheck();
            }}
          />

          <div className="rounded-xl border border-[#e3e6ec] bg-white p-6 shadow-sm sm:p-8 dark:border-[#242833] dark:bg-[#13161d]">
            <div className="mb-6">
              <h1 className="text-xl font-semibold tracking-tight text-[#111318] dark:text-[#f1f3f5]">
                {mode === 'login' ? 'Sign in to your vault' : 'Create your account'}
              </h1>
              <p className="mt-1.5 text-[13px] leading-relaxed text-[#5c6577] dark:text-[#9aa3b2]">
                {mode === 'login'
                  ? 'Enter your account email and master password to continue.'
                  : 'Your account password is also used as your vault master password.'}
              </p>
            </div>

            {authNotice && (
              <div
                role="status"
                className="mb-5 flex items-start gap-2.5 rounded-lg border border-[#4c6ef5]/30 bg-[#4c6ef5]/8 px-3.5 py-2.5 text-[13px] text-[#2b44b8] dark:border-[#5b7cfa]/35 dark:bg-[#5b7cfa]/12 dark:text-[#b8c6ff]"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{authNotice}</span>
              </div>
            )}

            {formError && (
              <div
                role="alert"
                className="mb-5 flex items-start gap-2.5 rounded-lg border border-red-300/80 bg-red-50 px-3.5 py-2.5 text-[13px] text-red-800 dark:border-red-500/35 dark:bg-red-500/12 dark:text-red-300"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <div>
                <label
                  htmlFor="auth-email"
                  className="mb-1.5 block text-[13px] font-medium text-[#2c3340] dark:text-[#d5dce6]"
                >
                  Email address
                </label>
                <input
                  id="auth-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  disabled={isSubmitting}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (fieldErrors.email) {
                      setFieldErrors((prev) => ({ ...prev, email: undefined }));
                    }
                  }}
                  placeholder="you@example.com"
                  aria-invalid={Boolean(fieldErrors.email)}
                  aria-describedby={fieldErrors.email ? 'auth-email-error' : undefined}
                  className="block h-10 w-full rounded-lg border border-[#d6dbe4] bg-white px-3 text-sm text-[#111318] placeholder-[#8690a2] transition-colors focus:border-[#4c6ef5] focus:outline-none focus:ring-2 focus:ring-[#4c6ef5]/20 disabled:cursor-not-allowed disabled:opacity-60 dark:border-[#2a303d] dark:bg-[#0e1015] dark:text-[#f1f3f5] dark:placeholder-[#5f687a] dark:focus:border-[#5b7cfa] dark:focus:ring-[#5b7cfa]/20"
                />
                {fieldErrors.email && (
                  <p id="auth-email-error" className="mt-1.5 text-xs text-red-600 dark:text-red-400">
                    {fieldErrors.email}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="auth-password"
                  className="mb-1.5 block text-[13px] font-medium text-[#2c3340] dark:text-[#d5dce6]"
                >
                  Master password
                </label>
                <div className="relative">
                  <input
                    id="auth-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                    required
                    value={password}
                    disabled={isSubmitting}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (fieldErrors.password) {
                        setFieldErrors((prev) => ({ ...prev, password: undefined }));
                      }
                    }}
                    placeholder={mode === 'login' ? 'Enter master password' : 'Create a master password'}
                    aria-invalid={Boolean(fieldErrors.password)}
                    aria-describedby={fieldErrors.password ? 'auth-password-error' : undefined}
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
                {fieldErrors.password && (
                  <p
                    id="auth-password-error"
                    className="mt-1.5 text-xs text-red-600 dark:text-red-400"
                  >
                    {fieldErrors.password}
                  </p>
                )}
              </div>

              {mode === 'signup' && (
                <div>
                  <label
                    htmlFor="auth-confirm-password"
                    className="mb-1.5 block text-[13px] font-medium text-[#2c3340] dark:text-[#d5dce6]"
                  >
                    Confirm master password
                  </label>
                  <div className="relative">
                    <input
                      id="auth-confirm-password"
                      name="confirmPassword"
                      type={showConfirmPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      required
                      value={confirmPassword}
                      disabled={isSubmitting}
                      onChange={(e) => {
                        setConfirmPassword(e.target.value);
                        if (fieldErrors.confirmPassword) {
                          setFieldErrors((prev) => ({
                            ...prev,
                            confirmPassword: undefined,
                          }));
                        }
                      }}
                      placeholder="Re-enter master password"
                      aria-invalid={Boolean(fieldErrors.confirmPassword)}
                      aria-describedby={
                        fieldErrors.confirmPassword ? 'auth-confirm-password-error' : undefined
                      }
                      className="block h-10 w-full rounded-lg border border-[#d6dbe4] bg-white pr-10 pl-3 text-sm text-[#111318] placeholder-[#8690a2] transition-colors focus:border-[#4c6ef5] focus:outline-none focus:ring-2 focus:ring-[#4c6ef5]/20 disabled:cursor-not-allowed disabled:opacity-60 dark:border-[#2a303d] dark:bg-[#0e1015] dark:text-[#f1f3f5] dark:placeholder-[#5f687a] dark:focus:border-[#5b7cfa] dark:focus:ring-[#5b7cfa]/20"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword((prev) => !prev)}
                      className="absolute inset-y-0 right-0 flex w-10 items-center justify-center rounded-r-lg text-[#6c7587] transition-colors hover:text-[#111318] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4c6ef5] dark:text-[#8b95a8] dark:hover:text-[#f1f3f5]"
                      aria-label={
                        showConfirmPassword
                          ? 'Hide confirmation password'
                          : 'Show confirmation password'
                      }
                    >
                      {showConfirmPassword ? (
                        <EyeOff className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Eye className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                  {fieldErrors.confirmPassword && (
                    <p
                      id="auth-confirm-password-error"
                      className="mt-1.5 text-xs text-red-600 dark:text-red-400"
                    >
                      {fieldErrors.confirmPassword}
                    </p>
                  )}
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmitting || serverStatus !== 'ready'}
                className="mt-2 inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#4c6ef5] px-4 text-sm font-medium text-white transition-colors hover:bg-[#3b5bdb] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4c6ef5] focus-visible:ring-offset-2 focus-visible:ring-offset-white disabled:cursor-not-allowed disabled:opacity-60 dark:bg-[#5b7cfa] dark:hover:bg-[#4c6ef5] dark:focus-visible:ring-offset-[#13161d]"
              >
                {isSubmitting && (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                )}
                <span>
                  {isSubmitting
                    ? mode === 'login'
                      ? 'Signing in...'
                      : 'Creating account...'
                    : mode === 'login'
                      ? 'Sign in'
                      : 'Create account'}
                </span>
              </button>
            </form>

            <div className="mt-6 border-t border-[#e3e6ec] pt-5 text-center text-[13px] text-[#5c6577] dark:border-[#242833] dark:text-[#9aa3b2]">
              {mode === 'login' ? (
                <>
                  Need an account?{' '}
                  <button
                    type="button"
                    onClick={() => switchMode('signup')}
                    disabled={isSubmitting}
                    className="font-medium text-[#3b5bdb] underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4c6ef5] disabled:opacity-50 dark:text-[#7c97ff]"
                  >
                    Create one
                  </button>
                </>
              ) : (
                <>
                  Already have an account?{' '}
                  <button
                    type="button"
                    onClick={() => switchMode('login')}
                    disabled={isSubmitting}
                    className="font-medium text-[#3b5bdb] underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4c6ef5] disabled:opacity-50 dark:text-[#7c97ff]"
                  >
                    Sign in
                  </button>
                </>
              )}
            </div>
          </div>

          <p className="px-2 text-center text-xs leading-relaxed text-[#6c7587] dark:text-[#778196]">
            Session tokens stay in memory only and clear on lock, logout, or reload. PyPasswordManager
            is an educational project with server-side encryption, not an audited zero-knowledge vault.
          </p>
        </div>
      </main>
    </div>
  );
}
