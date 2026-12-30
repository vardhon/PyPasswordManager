import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { api, ApiError } from '../services/api';
import type { ServerStatus } from '../types';

export const INACTIVITY_TIMEOUT_OPTIONS = [
  { label: '5 minutes', valueMs: 5 * 60 * 1000 },
  { label: '10 minutes', valueMs: 10 * 60 * 1000 },
  { label: '15 minutes', valueMs: 15 * 60 * 1000 },
  { label: '30 minutes', valueMs: 30 * 60 * 1000 },
] as const;

const DEFAULT_INACTIVITY_TIMEOUT_MS = 10 * 60 * 1000;
const WAKING_DELAY_MS = 2800;
const HEALTH_RETRY_DELAY_MS = 5000;
const HEALTH_MAX_WAIT_MS = 120_000;
const HEALTH_REQUEST_TIMEOUT_MS = 20_000;

interface AuthContextValue {
  /** JWT access token held strictly in application memory */
  token: string | null;
  userEmail: string | null;
  isAuthenticated: boolean;
  /** Message shown on auth screen after auto-lock or token expiry */
  authNotice: string | null;
  clearAuthNotice: () => void;
  /** Backend startup health check state */
  serverStatus: ServerStatus;
  serverError: string | null;
  retryHealthCheck: () => Promise<void>;
  /** Session inactivity timeout configuration */
  inactivityTimeoutMs: number;
  setInactivityTimeoutMs: (ms: number) => void;
  /** Auth actions */
  login: (email: string, masterPassword: string) => Promise<void>;
  signup: (email: string, masterPassword: string) => Promise<void>;
  logout: (notice?: string) => void;
  lockVault: () => void;
  handleSessionExpired: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  // Strictly in-memory session state (never written to localStorage/sessionStorage/IndexedDB)
  const [token, setToken] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  const [serverStatus, setServerStatus] = useState<ServerStatus>('checking');
  const [serverError, setServerError] = useState<string | null>(null);

  const [inactivityTimeoutMs, setInactivityTimeoutMs] = useState<number>(
    DEFAULT_INACTIVITY_TIMEOUT_MS
  );

  const healthAbortRef = useRef<AbortController | null>(null);
  const wakingTimerRef = useRef<number | null>(null);
  const inactivityTimerRef = useRef<number | null>(null);

  const clearHealthTimers = useCallback(() => {
    if (wakingTimerRef.current !== null) {
      window.clearTimeout(wakingTimerRef.current);
      wakingTimerRef.current = null;
    }
  }, []);

  const checkServerHealth = useCallback(async () => {
  healthAbortRef.current?.abort();
  clearHealthTimers();

  const controller = new AbortController();
  healthAbortRef.current = controller;

  const deadline = Date.now() + HEALTH_MAX_WAIT_MS;

  setServerStatus('checking');
  setServerError(null);

  wakingTimerRef.current = window.setTimeout(() => {
    if (!controller.signal.aborted) {
      setServerStatus('waking');
    }
  }, WAKING_DELAY_MS);

  while (!controller.signal.aborted && Date.now() < deadline) {
    try {
      const remaining = deadline - Date.now();

      await api.healthCheck(
        controller.signal,
        Math.min(HEALTH_REQUEST_TIMEOUT_MS, remaining)
      );

      if (controller.signal.aborted) return;

      clearHealthTimers();
      setServerStatus('ready');
      setServerError(null);
      return;

    } catch (err) {
      if (controller.signal.aborted) return;

      const retryable =
        err instanceof ApiError &&
        (
          err.kind === 'network' ||
          err.kind === 'timeout' ||
          [502, 503, 504].includes(err.status)
        );

      if (!retryable) {
        clearHealthTimers();
        setServerStatus('unreachable');
        setServerError(
          err instanceof Error ? err.message : 'Connection failed.'
        );
        return;
      }

      clearHealthTimers();
      setServerStatus('waking');

      const delay = Math.min(
        HEALTH_RETRY_DELAY_MS,
        Math.max(0, deadline - Date.now())
      );

      await new Promise<void>(resolve =>
        window.setTimeout(resolve, delay)
      );
    }
  }

  if (controller.signal.aborted) return;

  clearHealthTimers();
  setServerStatus('unreachable');
  setServerError(
    'The server is taking longer than expected to start. Please try again.'
  );
}, [clearHealthTimers]);

  // Run startup health checks with bounded retries
  useEffect(() => {
    void checkServerHealth();
    return () => {
      if (healthAbortRef.current) {
        healthAbortRef.current.abort();
      }
      clearHealthTimers();
    };
  }, [checkServerHealth, clearHealthTimers]);

  const clearSession = useCallback((notice?: string) => {
    setToken(null);
    setUserEmail(null);
    setAuthNotice(notice ?? null);
  }, []);

  const logout = useCallback(
    (notice?: string) => {
      clearSession(notice);
    },
    [clearSession]
  );

  const lockVault = useCallback(() => {
    clearSession('Your vault was locked and all decrypted data was cleared from memory.');
  }, [clearSession]);

  const handleSessionExpired = useCallback(() => {
    clearSession('Your session expired. Please sign in again to continue.');
  }, [clearSession]);

  const clearAuthNotice = useCallback(() => {
    setAuthNotice(null);
  }, []);

  const login = useCallback(async (email: string, masterPassword: string) => {
    const normalizedEmail = email.trim();
    const res = await api.login(normalizedEmail, masterPassword);
    if (!res?.access_token) {
      throw new ApiError('Authentication response did not include an access token.', 500, 'server');
    }
    setServerStatus('ready');
    setServerError(null);
    setAuthNotice(null);
    setUserEmail(normalizedEmail);
    setToken(res.access_token);
  }, []);

  const signup = useCallback(async (email: string, masterPassword: string) => {
    const normalizedEmail = email.trim();
    const res = await api.signup(normalizedEmail, masterPassword);
    if (!res?.access_token) {
      throw new ApiError('Registration response did not include an access token.', 500, 'server');
    }
    setServerStatus('ready');
    setServerError(null);
    setAuthNotice(null);
    setUserEmail(res.email || normalizedEmail);
    setToken(res.access_token);
  }, []);

  // Inactivity-based session locking while authenticated
  useEffect(() => {
    if (!token) {
      if (inactivityTimerRef.current !== null) {
        window.clearTimeout(inactivityTimerRef.current);
        inactivityTimerRef.current = null;
      }
      return;
    }

    const resetTimer = () => {
      if (inactivityTimerRef.current !== null) {
        window.clearTimeout(inactivityTimerRef.current);
      }
      inactivityTimerRef.current = window.setTimeout(() => {
        clearSession('Vault locked automatically after inactivity. Please sign in again.');
      }, inactivityTimeoutMs);
    };

    const activityEvents: Array<keyof WindowEventMap> = [
      'pointerdown',
      'keydown',
      'scroll',
      'touchstart',
    ];

    // Throttle resets slightly on high-frequency events
    let lastReset = Date.now();
    const handleActivity = () => {
      const now = Date.now();
      if (now - lastReset > 1000) {
        lastReset = now;
        resetTimer();
      }
    };

    resetTimer();
    activityEvents.forEach((eventName) => {
      window.addEventListener(eventName, handleActivity, { passive: true });
    });

    return () => {
      if (inactivityTimerRef.current !== null) {
        window.clearTimeout(inactivityTimerRef.current);
        inactivityTimerRef.current = null;
      }
      activityEvents.forEach((eventName) => {
        window.removeEventListener(eventName, handleActivity);
      });
    };
  }, [token, inactivityTimeoutMs, clearSession]);

  return (
    <AuthContext.Provider
      value={{
        token,
        userEmail,
        isAuthenticated: Boolean(token),
        authNotice,
        clearAuthNotice,
        serverStatus,
        serverError,
        retryHealthCheck: checkServerHealth,
        inactivityTimeoutMs,
        setInactivityTimeoutMs,
        login,
        signup,
        logout,
        lockVault,
        handleSessionExpired,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
