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
    if (healthAbortRef.current) {
      healthAbortRef.current.abort();
    }
    clearHealthTimers();

    const controller = new AbortController();
    healthAbortRef.current = controller;

    setServerStatus('checking');
    setServerError(null);

    // If Render cold-start takes longer than ~2.8s, inform the user clearly
    wakingTimerRef.current = window.setTimeout(() => {
      setServerStatus((current) => (current === 'checking' ? 'waking' : current));
    }, WAKING_DELAY_MS);

    try {
      await api.healthCheck(controller.signal);
      clearHealthTimers();
      setServerStatus('ready');
      setServerError(null);
    } catch (err) {
      clearHealthTimers();
      if (err instanceof ApiError && err.kind === 'aborted') {
        return;
      }
      setServerStatus('unreachable');
      setServerError(
        err instanceof Error
          ? err.message
          : 'Unable to reach the PyPasswordManager server.'
      );
    }
  }, [clearHealthTimers]);

  // Run a single startup health check (no continuous background pinging)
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
