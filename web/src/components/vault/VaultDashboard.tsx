import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  KeyRound,
  Lock,
  LogOut,
  Menu,
  Moon,
  Sun,
  Wand2,
  X,
} from 'lucide-react';
import {
  INACTIVITY_TIMEOUT_OPTIONS,
  useAuth,
} from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useToast } from '../../context/ToastContext';
import { api, ApiError } from '../../services/api';
import type { CredentialSummary, DecryptedCredential, ThemeMode } from '../../types';
import { copyToClipboard } from '../../utils/security';
import { PasswordGenerator } from '../generator/PasswordGenerator';
import { BrandMark } from '../ui/BrandMark';
import { ConfirmDeleteModal } from './ConfirmDeleteModal';
import { CredentialDetail } from './CredentialDetail';
import {
  CredentialFormModal,
  type CredentialFormValues,
} from './CredentialFormModal';
import { CredentialList } from './CredentialList';
import { MasterPasswordModal } from './MasterPasswordModal';

type SidebarView = 'vault' | 'generator';
type DecryptIntent = 'reveal' | 'copy' | 'edit';

const DECRYPT_MODAL_META: Record<
  DecryptIntent,
  { title: string; confirmLabel: string }
> = {
  reveal: {
    title: 'Decrypt password',
    confirmLabel: 'Reveal password',
  },
  copy: {
    title: 'Decrypt and copy',
    confirmLabel: 'Copy password',
  },
  edit: {
    title: 'Unlock to edit',
    confirmLabel: 'Continue to edit',
  },
};

function getDecryptDescription(intent: DecryptIntent | null, title?: string): string {
  const itemLabel = title || 'this credential';
  switch (intent) {
    case 'reveal':
      return `Enter your master password to reveal the saved password for ${itemLabel}. It will automatically hide and clear from memory after 30 seconds.`;
    case 'copy':
      return `Enter your master password to copy the saved password for ${itemLabel} to your clipboard without keeping it displayed.`;
    case 'edit':
      return `Enter your master password to decrypt ${itemLabel} before editing so unchanged passwords are preserved.`;
    default:
      return '';
  }
}

interface VaultSidebarProps {
  activeView: SidebarView;
  totalCount: number;
  isInitialLoading: boolean;
  inactivityTimeoutMs: number;
  theme: ThemeMode;
  userEmail: string | null;
  onNavigate: (view: SidebarView) => void;
  onCloseMobile: () => void;
  onInactivityTimeoutChange: (ms: number) => void;
  onToggleTheme: () => void;
  onLockVault: () => void;
  onLogout: () => void;
}

function VaultSidebar({
  activeView,
  totalCount,
  isInitialLoading,
  inactivityTimeoutMs,
  theme,
  userEmail,
  onNavigate,
  onCloseMobile,
  onInactivityTimeoutChange,
  onToggleTheme,
  onLockVault,
  onLogout,
}: VaultSidebarProps) {
  return (
    <div className="flex h-full flex-col bg-[#f4f5f7] dark:bg-[#0c0d10]">
      {/* Brand header */}
      <div className="flex h-14 shrink-0 items-center justify-between border-b border-[#e3e6ec] px-4 dark:border-[#1c202a]">
        <BrandMark />
        <button
          type="button"
          onClick={onCloseMobile}
          className="flex h-8 w-8 items-center justify-center rounded-lg text-[#5c6577] hover:bg-[#e7eaef] hover:text-[#111318] lg:hidden dark:text-[#9aa3b2] dark:hover:bg-[#1a1e27] dark:hover:text-[#f1f3f5]"
          aria-label="Close navigation menu"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Primary navigation */}
      <nav aria-label="Vault navigation" className="flex-1 space-y-1 px-3 py-4">
        <button
          type="button"
          onClick={() => onNavigate('vault')}
          className={`flex h-9 w-full items-center justify-between gap-2.5 rounded-lg px-3 text-[13.5px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4c6ef5] ${
            activeView === 'vault'
              ? 'bg-[#e6e9f0] text-[#111318] dark:bg-[#1a1e27] dark:text-[#f1f3f5]'
              : 'text-[#4d5666] hover:bg-[#ebedf2] hover:text-[#111318] dark:text-[#9aa3b2] dark:hover:bg-[#15181f] dark:hover:text-[#f1f3f5]'
          }`}
        >
          <span className="flex items-center gap-2.5 truncate">
            <KeyRound className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="truncate">All credentials</span>
          </span>
          {!isInitialLoading && (
            <span className="font-mono text-xs tabular-nums text-[#6c7587] dark:text-[#7c869a]">
              {totalCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => onNavigate('generator')}
          className={`flex h-9 w-full items-center gap-2.5 rounded-lg px-3 text-[13.5px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4c6ef5] ${
            activeView === 'generator'
              ? 'bg-[#e6e9f0] text-[#111318] dark:bg-[#1a1e27] dark:text-[#f1f3f5]'
              : 'text-[#4d5666] hover:bg-[#ebedf2] hover:text-[#111318] dark:text-[#9aa3b2] dark:hover:bg-[#15181f] dark:hover:text-[#f1f3f5]'
          }`}
        >
          <Wand2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="truncate">Password generator</span>
        </button>
      </nav>

      {/* Bottom utility controls */}
      <div className="shrink-0 space-y-3 border-t border-[#e3e6ec] px-3 py-4 dark:border-[#1c202a]">
        {/* Auto-lock selector */}
        <div className="px-1">
          <label
            htmlFor="auto-lock-timeout"
            className="mb-1 block text-[11px] font-medium text-[#6c7587] dark:text-[#7c869a]"
          >
            Auto-lock after inactivity
          </label>
          <select
            id="auto-lock-timeout"
            value={inactivityTimeoutMs}
            onChange={(e) => onInactivityTimeoutChange(Number(e.target.value))}
            className="h-8 w-full rounded-md border border-[#d6dbe4] bg-white px-2 text-xs text-[#111318] focus:border-[#4c6ef5] focus:outline-none focus:ring-2 focus:ring-[#4c6ef5]/20 dark:border-[#242833] dark:bg-[#13161d] dark:text-[#e6e9ef] dark:focus:border-[#5b7cfa]"
          >
            {INACTIVITY_TIMEOUT_OPTIONS.map((option) => (
              <option key={option.valueMs} value={option.valueMs}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        {/* Theme toggle & Lock */}
        <div className="space-y-1">
          <button
            type="button"
            onClick={onToggleTheme}
            className="flex h-9 w-full items-center gap-2.5 rounded-lg px-3 text-[13px] font-medium text-[#4d5666] transition-colors hover:bg-[#ebedf2] hover:text-[#111318] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4c6ef5] dark:text-[#9aa3b2] dark:hover:bg-[#15181f] dark:hover:text-[#f1f3f5]"
          >
            {theme === 'dark' ? (
              <>
                <Sun className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Light theme</span>
              </>
            ) : (
              <>
                <Moon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Dark theme</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onLockVault}
            className="flex h-9 w-full items-center gap-2.5 rounded-lg px-3 text-[13px] font-medium text-[#4d5666] transition-colors hover:bg-[#ebedf2] hover:text-[#111318] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4c6ef5] dark:text-[#9aa3b2] dark:hover:bg-[#15181f] dark:hover:text-[#f1f3f5]"
          >
            <Lock className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Lock vault</span>
          </button>
        </div>

        {/* Account & Logout */}
        <div className="border-t border-[#e3e6ec] pt-3 dark:border-[#1c202a]">
          <p
            className="truncate px-3 text-xs font-medium text-[#2c3340] dark:text-[#d5dce6]"
            title={userEmail || undefined}
          >
            {userEmail || 'Signed in'}
          </p>
          <button
            type="button"
            onClick={onLogout}
            className="mt-1.5 flex h-9 w-full items-center gap-2.5 rounded-lg px-3 text-[13px] font-medium text-red-600 transition-colors hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 dark:text-red-400 dark:hover:bg-red-500/10"
          >
            <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Log out</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export function VaultDashboard() {
  const {
    token,
    userEmail,
    logout,
    lockVault,
    handleSessionExpired,
    inactivityTimeoutMs,
    setInactivityTimeoutMs,
  } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const toast = useToast();

  // Navigation & mobile responsive state
  const [activeView, setActiveView] = useState<SidebarView>('vault');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [showMobileDetail, setShowMobileDetail] = useState(false);

  // Complete credential metadata list (always kept separate from search query)
  const [allCredentials, setAllCredentials] = useState<CredentialSummary[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [listError, setListError] = useState<string | null>(null);

  // Decrypted state (held strictly in component memory only while actively revealed)
  const [decryptedCredential, setDecryptedCredential] =
    useState<DecryptedCredential | null>(null);
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);

  // Master password decrypt modal state
  const [decryptIntent, setDecryptIntent] = useState<DecryptIntent | null>(null);
  const [isDecrypting, setIsDecrypting] = useState(false);
  const [decryptError, setDecryptError] = useState<string | null>(null);

  // Create / Edit credential form modal state
  const [formMode, setFormMode] = useState<'create' | 'edit' | null>(null);
  const [editInitialCredential, setEditInitialCredential] =
    useState<DecryptedCredential | null>(null);
  const [isSavingForm, setIsSavingForm] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Delete confirmation modal state
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // Lifecycle & stale-response protection refs
  const isMountedRef = useRef(true);
  const sessionActiveRef = useRef(Boolean(token));
  const activeViewRef = useRef<SidebarView>(activeView);
  const selectedIdRef = useRef<number | null>(selectedId);

  const listRequestIdRef = useRef(0);
  const listAbortRef = useRef<AbortController | null>(null);
  const hasLoadedOnceRef = useRef(false);

  const decryptRequestIdRef = useRef(0);
  const decryptAbortRef = useRef<AbortController | null>(null);

  const mutationRequestIdRef = useRef(0);
  const mutationAbortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    sessionActiveRef.current = Boolean(token);
  }, [token]);

  useEffect(() => {
    activeViewRef.current = activeView;
  }, [activeView]);

  useEffect(() => {
    selectedIdRef.current = selectedId;
  }, [selectedId]);

  const cancelPendingListFetch = useCallback(() => {
    listRequestIdRef.current += 1;
    if (listAbortRef.current) {
      listAbortRef.current.abort();
      listAbortRef.current = null;
    }
  }, []);

  const cancelPendingDecrypt = useCallback(() => {
    decryptRequestIdRef.current += 1;
    if (decryptAbortRef.current) {
      decryptAbortRef.current.abort();
      decryptAbortRef.current = null;
    }
    if (isMountedRef.current) {
      setIsDecrypting(false);
    }
  }, []);

  const cancelPendingMutations = useCallback(() => {
    mutationRequestIdRef.current += 1;
    if (mutationAbortRef.current) {
      mutationAbortRef.current.abort();
      mutationAbortRef.current = null;
    }
    if (isMountedRef.current) {
      setIsSavingForm(false);
      setIsDeleting(false);
    }
  }, []);

  const cancelAllPendingRequests = useCallback(() => {
    cancelPendingListFetch();
    cancelPendingDecrypt();
    cancelPendingMutations();
  }, [cancelPendingListFetch, cancelPendingDecrypt, cancelPendingMutations]);

  const clearDecryptedState = useCallback(() => {
    setDecryptedCredential(null);
    setIsPasswordVisible(false);
  }, []);

  const clearSensitiveUiState = useCallback(() => {
    clearDecryptedState();
    setDecryptIntent(null);
    setDecryptError(null);
    setFormMode(null);
    setEditInitialCredential(null);
    setFormError(null);
    setIsDeleteOpen(false);
    setDeleteError(null);
  }, [clearDecryptedState]);

  const abortAndExpireSession = useCallback(() => {
    sessionActiveRef.current = false;
    cancelAllPendingRequests();
    if (isMountedRef.current) {
      clearSensitiveUiState();
      setAllCredentials([]);
      setSelectedId(null);
      setSearchQuery('');
    }
    handleSessionExpired();
  }, [cancelAllPendingRequests, clearSensitiveUiState, handleSessionExpired]);

  // Mount/unmount lifecycle guard: abort every pending request when leaving VaultDashboard
  useEffect(() => {
    isMountedRef.current = true;
    sessionActiveRef.current = Boolean(token);
    return () => {
      isMountedRef.current = false;
      sessionActiveRef.current = false;
      cancelAllPendingRequests();
    };
  }, [cancelAllPendingRequests, token]);

  // Instant client-side filtering (zero network requests on typing)
  const filteredCredentials = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) {
      return allCredentials;
    }
    return allCredentials.filter((item) => {
      const titleMatch = (item.title || '').toLowerCase().includes(query);
      const urlMatch = (item.website_url || '').toLowerCase().includes(query);
      return titleMatch || urlMatch;
    });
  }, [allCredentials, searchQuery]);

  const selectedCredential = useMemo(
    () => filteredCredentials.find((item) => item.id === selectedId) ?? null,
    [filteredCredentials, selectedId]
  );

  // Keep selection, pending decrypts, and decrypted state consistent with visible filtered list
  useEffect(() => {
    if (selectedId === null) {
      if (decryptedCredential !== null) {
        clearDecryptedState();
      }
      return;
    }

    const stillVisible = filteredCredentials.some((item) => item.id === selectedId);
    if (!stillVisible) {
      cancelPendingDecrypt();
      setSelectedId(null);
      clearDecryptedState();
      setDecryptIntent(null);
      setDecryptError(null);
      setIsDeleteOpen(false);
      setDeleteError(null);
      setShowMobileDetail(false);
    }
  }, [
    filteredCredentials,
    selectedId,
    decryptedCredential,
    clearDecryptedState,
    cancelPendingDecrypt,
  ]);

  // Clear decrypted state and cancel pending decryption if user leaves the vault view
  useEffect(() => {
    if (activeView !== 'vault') {
      cancelPendingDecrypt();
      clearDecryptedState();
      setDecryptIntent(null);
      setDecryptError(null);
    }
  }, [activeView, cancelPendingDecrypt, clearDecryptedState]);

  // Fetch complete authenticated credential metadata list from GET /passwords/
  const fetchAllCredentials = useCallback(async () => {
    if (!token || !sessionActiveRef.current) return;

    cancelPendingListFetch();
    const controller = new AbortController();
    listAbortRef.current = controller;
    const requestId = listRequestIdRef.current;

    const isFirstLoad = !hasLoadedOnceRef.current;
    if (isFirstLoad) {
      setIsInitialLoading(true);
    } else {
      setIsRefreshing(true);
    }
    setListError(null);

    try {
      const items = await api.listCredentials(token, undefined, controller.signal);

      if (
        !isMountedRef.current ||
        !sessionActiveRef.current ||
        requestId !== listRequestIdRef.current
      ) {
        return;
      }

      const safeItems = Array.isArray(items) ? items : [];
      hasLoadedOnceRef.current = true;
      setAllCredentials(safeItems);

      // On first load only, select the first item so desktop detail panel is populated
      if (isFirstLoad && safeItems.length > 0) {
        setSelectedId((prev) => (prev === null ? safeItems[0].id : prev));
      }
    } catch (err) {
      if (
        !isMountedRef.current ||
        !sessionActiveRef.current ||
        requestId !== listRequestIdRef.current
      ) {
        return;
      }
      if (err instanceof ApiError && err.kind === 'aborted') {
        return;
      }
      if (err instanceof ApiError && err.kind === 'auth_expired') {
        abortAndExpireSession();
        return;
      }
      setListError(
        err instanceof Error
          ? err.message
          : 'Unable to load credentials from the server.'
      );
    } finally {
      if (
        isMountedRef.current &&
        sessionActiveRef.current &&
        requestId === listRequestIdRef.current
      ) {
        setIsInitialLoading(false);
        setIsRefreshing(false);
      }
    }
  }, [token, cancelPendingListFetch, abortAndExpireSession]);

  // Fetch complete list once after login
  useEffect(() => {
    void fetchAllCredentials();
    return () => {
      cancelPendingListFetch();
    };
  }, [fetchAllCredentials, cancelPendingListFetch]);

  const handleRefresh = useCallback(() => {
    void fetchAllCredentials();
  }, [fetchAllCredentials]);

  const handleSelectCredential = useCallback(
    (credential: CredentialSummary) => {
      if (credential.id !== selectedId) {
        cancelPendingDecrypt();
        clearDecryptedState();
        setDecryptIntent(null);
        setDecryptError(null);
        setSelectedId(credential.id);
      }
      setShowMobileDetail(true);
    },
    [selectedId, cancelPendingDecrypt, clearDecryptedState]
  );

  const handleOpenCreate = useCallback(() => {
    cancelPendingDecrypt();
    setDecryptIntent(null);
    setDecryptError(null);
    setFormError(null);
    setEditInitialCredential(null);
    setFormMode('create');
    setIsMobileMenuOpen(false);
  }, [cancelPendingDecrypt]);

  const handleRequestDecrypt = useCallback(
    (intent: DecryptIntent) => {
      if (!selectedCredential) return;
      cancelPendingDecrypt();
      setDecryptError(null);
      setDecryptIntent(intent);
    },
    [selectedCredential, cancelPendingDecrypt]
  );

  const handleDecryptSubmit = useCallback(
    async (masterPassword: string) => {
      if (!token || !sessionActiveRef.current || !selectedCredential || !decryptIntent) {
        return;
      }

      cancelPendingDecrypt();
      const controller = new AbortController();
      decryptAbortRef.current = controller;
      const requestId = decryptRequestIdRef.current;

      const targetId = selectedCredential.id;
      const intent = decryptIntent;

      setIsDecrypting(true);
      setDecryptError(null);

      try {
        const decrypted = await api.decryptCredential(
          token,
          targetId,
          masterPassword,
          controller.signal
        );

        // Discard stale, cancelled, unmounted, cross-credential, or post-logout responses
        if (
          !isMountedRef.current ||
          !sessionActiveRef.current ||
          requestId !== decryptRequestIdRef.current ||
          selectedIdRef.current !== targetId ||
          activeViewRef.current !== 'vault'
        ) {
          return;
        }

        decryptAbortRef.current = null;
        setDecryptIntent(null);

        if (intent === 'edit') {
          clearDecryptedState();
          setEditInitialCredential(decrypted);
          setFormError(null);
          setFormMode('edit');
          return;
        }

        if (intent === 'copy') {
          // Do not retain decrypted plaintext in React state when copying directly
          clearDecryptedState();
          const ok = await copyToClipboard(decrypted.password);
          if (
            !isMountedRef.current ||
            !sessionActiveRef.current ||
            requestId !== decryptRequestIdRef.current
          ) {
            return;
          }
          if (ok) {
            toast.success('Password copied to clipboard');
          } else {
            toast.error('Copy failed', 'Your browser blocked clipboard access.');
          }
          return;
        }

        // intent === 'reveal'
        setDecryptedCredential(decrypted);
        setIsPasswordVisible(true);
      } catch (err) {
        if (
          !isMountedRef.current ||
          !sessionActiveRef.current ||
          requestId !== decryptRequestIdRef.current
        ) {
          return;
        }

        if (err instanceof ApiError && err.kind === 'aborted') {
          return;
        }

        if (err instanceof ApiError && err.kind === 'auth_expired') {
          abortAndExpireSession();
          return;
        }

        if (err instanceof ApiError && err.kind === 'invalid_master_password') {
          setDecryptError(err.message || 'Incorrect master password. Please try again.');
          return;
        }

        setDecryptError(
          err instanceof Error
            ? err.message
            : 'Unable to decrypt this credential. Please try again.'
        );
      } finally {
        if (
          isMountedRef.current &&
          sessionActiveRef.current &&
          requestId === decryptRequestIdRef.current
        ) {
          decryptAbortRef.current = null;
          setIsDecrypting(false);
        }
      }
    },
    [
      token,
      selectedCredential,
      decryptIntent,
      cancelPendingDecrypt,
      clearDecryptedState,
      abortAndExpireSession,
      toast,
    ]
  );

  const handleFormSubmit = useCallback(
    async (values: CredentialFormValues) => {
      if (!token || !sessionActiveRef.current || !formMode) return;

      cancelPendingMutations();
      const controller = new AbortController();
      mutationAbortRef.current = controller;
      const requestId = mutationRequestIdRef.current;

      const currentMode = formMode;
      const targetEditId = editInitialCredential?.id ?? null;

      setIsSavingForm(true);
      setFormError(null);

      try {
        if (currentMode === 'create') {
          await api.createCredential(token, values, controller.signal);
          if (
            !isMountedRef.current ||
            !sessionActiveRef.current ||
            requestId !== mutationRequestIdRef.current
          ) {
            return;
          }
          toast.success('Credential saved', `Added ${values.title} to your vault.`);
        } else if (currentMode === 'edit' && targetEditId !== null) {
          await api.updateCredential(token, targetEditId, values, controller.signal);
          if (
            !isMountedRef.current ||
            !sessionActiveRef.current ||
            requestId !== mutationRequestIdRef.current
          ) {
            return;
          }
          clearDecryptedState();
          toast.success('Credential updated', `Saved changes to ${values.title}.`);
        }

        mutationAbortRef.current = null;
        setFormMode(null);
        setEditInitialCredential(null);
        setFormError(null);
        await fetchAllCredentials();
      } catch (err) {
        if (
          !isMountedRef.current ||
          !sessionActiveRef.current ||
          requestId !== mutationRequestIdRef.current
        ) {
          return;
        }

        if (err instanceof ApiError && err.kind === 'aborted') {
          return;
        }

        if (err instanceof ApiError && err.kind === 'auth_expired') {
          abortAndExpireSession();
          return;
        }

        if (err instanceof ApiError && err.kind === 'invalid_master_password') {
          setFormError(err.message || 'Incorrect master password. Please try again.');
          return;
        }

        setFormError(
          err instanceof Error ? err.message : 'Unable to save credential. Please try again.'
        );
      } finally {
        if (
          isMountedRef.current &&
          sessionActiveRef.current &&
          requestId === mutationRequestIdRef.current
        ) {
          mutationAbortRef.current = null;
          setIsSavingForm(false);
        }
      }
    },
    [
      token,
      formMode,
      editInitialCredential,
      cancelPendingMutations,
      clearDecryptedState,
      fetchAllCredentials,
      abortAndExpireSession,
      toast,
    ]
  );

  const handleConfirmDelete = useCallback(async () => {
    if (!token || !sessionActiveRef.current || !selectedCredential) return;

    cancelPendingMutations();
    cancelPendingDecrypt();
    const controller = new AbortController();
    mutationAbortRef.current = controller;
    const requestId = mutationRequestIdRef.current;

    const targetId = selectedCredential.id;
    const targetTitle = selectedCredential.title;

    setIsDeleting(true);
    setDeleteError(null);

    try {
      await api.deleteCredential(token, targetId, controller.signal);

      if (
        !isMountedRef.current ||
        !sessionActiveRef.current ||
        requestId !== mutationRequestIdRef.current
      ) {
        return;
      }

      mutationAbortRef.current = null;
      setIsDeleteOpen(false);
      setDeleteError(null);
      clearDecryptedState();
      setShowMobileDetail(false);
      setSelectedId((prev) => (prev === targetId ? null : prev));
      toast.success('Credential deleted', `Removed ${targetTitle} from your vault.`);
      await fetchAllCredentials();
    } catch (err) {
      if (
        !isMountedRef.current ||
        !sessionActiveRef.current ||
        requestId !== mutationRequestIdRef.current
      ) {
        return;
      }

      if (err instanceof ApiError && err.kind === 'aborted') {
        return;
      }

      if (err instanceof ApiError && err.kind === 'auth_expired') {
        abortAndExpireSession();
        return;
      }

      setDeleteError(
        err instanceof Error ? err.message : 'Unable to delete credential.'
      );
    } finally {
      if (
        isMountedRef.current &&
        sessionActiveRef.current &&
        requestId === mutationRequestIdRef.current
      ) {
        mutationAbortRef.current = null;
        setIsDeleting(false);
      }
    }
  }, [
    token,
    selectedCredential,
    cancelPendingMutations,
    cancelPendingDecrypt,
    clearDecryptedState,
    fetchAllCredentials,
    abortAndExpireSession,
    toast,
  ]);

  const handleLogout = useCallback(() => {
    sessionActiveRef.current = false;
    cancelAllPendingRequests();
    clearSensitiveUiState();
    setAllCredentials([]);
    setSelectedId(null);
    setSearchQuery('');
    logout();
    toast.info('Signed out', 'Sensitive data cleared from memory.');
  }, [cancelAllPendingRequests, clearSensitiveUiState, logout, toast]);

  const handleLockVault = useCallback(() => {
    sessionActiveRef.current = false;
    cancelAllPendingRequests();
    clearSensitiveUiState();
    setAllCredentials([]);
    setSelectedId(null);
    setSearchQuery('');
    lockVault();
  }, [cancelAllPendingRequests, clearSensitiveUiState, lockVault]);

  const navigateView = useCallback(
    (view: SidebarView) => {
      if (view !== 'vault') {
        cancelPendingDecrypt();
        clearDecryptedState();
        setDecryptIntent(null);
        setDecryptError(null);
      }
      setActiveView(view);
      setIsMobileMenuOpen(false);
      if (view === 'vault') {
        setShowMobileDetail(false);
      }
    },
    [cancelPendingDecrypt, clearDecryptedState]
  );

  const handleCloseMobileMenu = useCallback(() => {
    setIsMobileMenuOpen(false);
  }, []);

  // Hiding always discards decrypted plaintext from React state
  const handleHidePassword = useCallback(() => {
    clearDecryptedState();
  }, [clearDecryptedState]);

  const handleOpenDelete = useCallback(() => {
    cancelPendingDecrypt();
    setDeleteError(null);
    setIsDeleteOpen(true);
  }, [cancelPendingDecrypt]);

  const handleBackToList = useCallback(() => {
    cancelPendingDecrypt();
    clearDecryptedState();
    setShowMobileDetail(false);
  }, [cancelPendingDecrypt, clearDecryptedState]);

  const handleCloseDecryptModal = useCallback(() => {
    cancelPendingDecrypt();
    setDecryptIntent(null);
    setDecryptError(null);
  }, [cancelPendingDecrypt]);

  const handleCloseFormModal = useCallback(() => {
    setFormMode(null);
    setEditInitialCredential(null);
    setFormError(null);
  }, []);

  const handleCloseDeleteModal = useCallback(() => {
    setIsDeleteOpen(false);
    setDeleteError(null);
  }, []);

  return (
    <div className="flex h-screen w-full overflow-hidden bg-[#f4f5f7] text-[#111318] dark:bg-[#0c0d10] dark:text-[#f1f3f5]">
      {/* Desktop Left Sidebar */}
      <aside className="hidden h-full w-60 shrink-0 border-r border-[#e3e6ec] lg:block dark:border-[#1c202a]">
        <VaultSidebar
          activeView={activeView}
          totalCount={allCredentials.length}
          isInitialLoading={isInitialLoading}
          inactivityTimeoutMs={inactivityTimeoutMs}
          theme={theme}
          userEmail={userEmail}
          onNavigate={navigateView}
          onCloseMobile={handleCloseMobileMenu}
          onInactivityTimeoutChange={setInactivityTimeoutMs}
          onToggleTheme={toggleTheme}
          onLockVault={handleLockVault}
          onLogout={handleLogout}
        />
      </aside>

      {/* Mobile Navigation Drawer */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#0c0d10]/65 backdrop-blur-[2px]"
            onClick={handleCloseMobileMenu}
            aria-hidden="true"
          />
          <aside className="relative z-10 h-full w-72 max-w-[82vw] border-r border-[#e3e6ec] shadow-xl dark:border-[#242833]">
            <VaultSidebar
              activeView={activeView}
              totalCount={allCredentials.length}
              isInitialLoading={isInitialLoading}
              inactivityTimeoutMs={inactivityTimeoutMs}
              theme={theme}
              userEmail={userEmail}
              onNavigate={navigateView}
              onCloseMobile={handleCloseMobileMenu}
              onInactivityTimeoutChange={setInactivityTimeoutMs}
              onToggleTheme={toggleTheme}
              onLockVault={handleLockVault}
              onLogout={handleLogout}
            />
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Compact Mobile Top Header */}
        <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-[#e3e6ec] bg-white px-4 lg:hidden dark:border-[#1f232d] dark:bg-[#111318]">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(true)}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[#4d5666] transition-colors hover:bg-[#f1f3f6] hover:text-[#111318] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4c6ef5] dark:text-[#b4bccb] dark:hover:bg-[#1c202a] dark:hover:text-[#f1f3f5]"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
            <BrandMark />
          </div>

          <button
            type="button"
            onClick={() => navigateView(activeView === 'vault' ? 'generator' : 'vault')}
            className="inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#e3e6ec] bg-[#f4f5f7] px-2.5 text-xs font-medium text-[#2c3340] dark:border-[#242833] dark:bg-[#171a22] dark:text-[#d5dce6]"
          >
            {activeView === 'vault' ? (
              <>
                <Wand2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Generator</span>
              </>
            ) : (
              <>
                <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Vault</span>
              </>
            )}
          </button>
        </header>

        {/* Active View */}
        {activeView === 'vault' ? (
          <main className="flex min-h-0 flex-1 overflow-hidden">
            {/* Middle Panel: Credential List */}
            <div
              className={`h-full min-h-0 w-full shrink-0 lg:block lg:w-80 xl:w-[360px] ${
                showMobileDetail ? 'hidden lg:block' : 'block'
              }`}
            >
              <CredentialList
                credentials={filteredCredentials}
                totalCount={allCredentials.length}
                selectedId={selectedId}
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                onSelect={handleSelectCredential}
                onAddNew={handleOpenCreate}
                onRefresh={handleRefresh}
                isLoading={isInitialLoading}
                isRefreshing={isRefreshing}
                error={listError}
              />
            </div>

            {/* Right Panel: Credential Details */}
            <div
              className={`h-full min-h-0 min-w-0 flex-1 lg:block ${
                showMobileDetail ? 'block' : 'hidden lg:block'
              }`}
            >
              <CredentialDetail
                credential={selectedCredential}
                decryptedCredential={decryptedCredential}
                isPasswordVisible={isPasswordVisible}
                onHidePassword={handleHidePassword}
                onRequestDecrypt={handleRequestDecrypt}
                onDelete={handleOpenDelete}
                onBack={handleBackToList}
                onAddNew={handleOpenCreate}
              />
            </div>
          </main>
        ) : (
          <main className="vault-scroll min-h-0 flex-1 overflow-y-auto bg-[#fafbfc] dark:bg-[#0e1015]">
            <div className="animate-fade-in mx-auto w-full max-w-xl px-5 py-8 sm:px-8 sm:py-12">
              <div className="mb-6">
                <h1 className="text-xl font-semibold tracking-tight text-[#111318] dark:text-[#f1f3f5]">
                  Password generator
                </h1>
                <p className="mt-1 text-[13px] leading-relaxed text-[#5c6577] dark:text-[#9aa3b2]">
                  Generate strong, unpredictable passwords locally using the Web Crypto API.
                </p>
              </div>
              <PasswordGenerator />
            </div>
          </main>
        )}
      </div>

      {/* Master password prompt modal for reveal / copy / edit */}
      <MasterPasswordModal
        isOpen={decryptIntent !== null}
        title={decryptIntent ? DECRYPT_MODAL_META[decryptIntent].title : 'Decrypt credential'}
        description={getDecryptDescription(decryptIntent, selectedCredential?.title)}
        confirmLabel={
          decryptIntent ? DECRYPT_MODAL_META[decryptIntent].confirmLabel : 'Unlock'
        }
        isSubmitting={isDecrypting}
        error={decryptError}
        onSubmit={handleDecryptSubmit}
        onClose={handleCloseDecryptModal}
      />

      {/* Add / Edit credential modal */}
      <CredentialFormModal
        isOpen={formMode !== null}
        mode={formMode || 'create'}
        initialCredential={editInitialCredential}
        defaultEmail={userEmail}
        isSubmitting={isSavingForm}
        error={formError}
        onSubmit={handleFormSubmit}
        onClose={handleCloseFormModal}
      />

      {/* Delete confirmation modal */}
      <ConfirmDeleteModal
        isOpen={isDeleteOpen}
        credentialTitle={selectedCredential?.title || 'this credential'}
        isDeleting={isDeleting}
        error={deleteError}
        onConfirm={handleConfirmDelete}
        onClose={handleCloseDeleteModal}
      />
    </div>
  );
}
