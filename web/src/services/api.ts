import type {
  CreateCredentialPayload,
  CredentialSummary,
  DecryptedCredential,
  HealthResponse,
  LoginResponse,
  SignupResponse,
  UpdateCredentialPayload,
} from '../types';

const DEFAULT_API_BASE_URL = 'https://pypasswordmanager.onrender.com';
export const REQUEST_TIMEOUT_MS = 120_000;

function resolveApiBaseUrl(): string {
  const configured = import.meta.env.VITE_API_BASE_URL?.trim();
  const candidate = configured || DEFAULT_API_BASE_URL;
  const normalized = candidate.replace(/\/+$/, '');

  try {
    const parsed = new URL(normalized);
    const isLocalHost =
      parsed.hostname === 'localhost' ||
      parsed.hostname === '127.0.0.1' ||
      parsed.hostname === '[::1]';

    if (parsed.protocol === 'https:' || (parsed.protocol === 'http:' && isLocalHost)) {
      return normalized;
    }

    // Refuse insecure HTTP origins for remote production endpoints
    if (parsed.protocol === 'http:' && !isLocalHost) {
      return normalized.replace(/^http:\/\//i, 'https://');
    }
  } catch {
    return DEFAULT_API_BASE_URL;
  }

  return DEFAULT_API_BASE_URL;
}

export const API_BASE_URL = resolveApiBaseUrl();

export type ApiErrorKind =
  | 'timeout'
  | 'network'
  | 'aborted'
  | 'auth_expired'
  | 'invalid_credentials'
  | 'invalid_master_password'
  | 'conflict'
  | 'not_found'
  | 'validation'
  | 'server'
  | 'http';

export class ApiError extends Error {
  public readonly status: number;
  public readonly kind: ApiErrorKind;
  public readonly detail?: string;

  constructor(message: string, status: number, kind: ApiErrorKind, detail?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.kind = kind;
    this.detail = detail;
  }
}

interface ValidationDetailItem {
  loc?: Array<string | number>;
  msg?: string;
  type?: string;
}

function formatFieldName(loc?: Array<string | number>): string | null {
  if (!loc || loc.length === 0) return null;
  const last = loc[loc.length - 1];
  if (typeof last !== 'string') return null;
  const map: Record<string, string> = {
    email: 'Email',
    username: 'Email',
    password: 'Password',
    master_password: 'Master password',
    website_url: 'Website URL',
    title: 'Title',
  };
  return map[last] || last.replace(/_/g, ' ');
}

function parseFastApiDetail(payload: unknown): string | undefined {
  if (!payload || typeof payload !== 'object') return undefined;
  const detail = (payload as { detail?: unknown }).detail;

  if (typeof detail === 'string' && detail.trim()) {
    return detail.trim();
  }

  if (Array.isArray(detail) && detail.length > 0) {
    const messages = detail
      .map((item) => {
        if (typeof item === 'string') return item.trim();
        if (item && typeof item === 'object') {
          const typed = item as ValidationDetailItem;
          const msg = typeof typed.msg === 'string' ? typed.msg.trim() : '';
          if (!msg) return '';
          const field = formatFieldName(typed.loc);
          // Clean Pydantic prefix if present
          const cleanedMsg = msg.replace(/^value error,\s*/i, '');
          return field ? `${field}: ${cleanedMsg}` : cleanedMsg;
        }
        return '';
      })
      .filter(Boolean);

    if (messages.length > 0) {
      return messages.join(' · ');
    }
  }

  const message = (payload as { message?: unknown }).message;
  if (typeof message === 'string' && message.trim()) {
    return message.trim();
  }

  return undefined;
}

function classifyHttpError(
  status: number,
  detail: string | undefined,
  context: 'health' | 'login' | 'signup' | 'vault' | 'master_password_op'
): ApiError {
  const lowerDetail = (detail || '').toLowerCase();

  if (status === 401) {
    if (
      context === 'master_password_op' &&
      (lowerDetail.includes('master') ||
        lowerDetail.includes('incorrect') ||
        lowerDetail.includes('wrong') ||
        lowerDetail.includes('decrypt') ||
        lowerDetail.includes('invalid password'))
    ) {
      return new ApiError(
        detail || 'Incorrect master password. Please try again.',
        status,
        'invalid_master_password',
        detail
      );
    }

    return new ApiError(
      'Your session has expired. Please sign in again.',
      status,
      'auth_expired',
      detail
    );
  }

  if (status === 403) {
    if (context === 'login') {
      return new ApiError(
        detail || 'Invalid email address or master password.',
        status,
        'invalid_credentials',
        detail
      );
    }

    if (context === 'master_password_op') {
      // Distinguish expired JWT token from wrong master password on protected ops
      const looksLikeTokenError =
        lowerDetail.includes('token') ||
        lowerDetail.includes('validate credentials') ||
        lowerDetail.includes('not authenticated') ||
        lowerDetail.includes('expired') ||
        lowerDetail.includes('signature') ||
        lowerDetail.includes('jwt');

      if (looksLikeTokenError) {
        return new ApiError(
          'Your session has expired. Please sign in again.',
          status,
          'auth_expired',
          detail
        );
      }

      return new ApiError(
        detail || 'Incorrect master password. Please try again.',
        status,
        'invalid_master_password',
        detail
      );
    }

    return new ApiError(
      detail || 'You do not have permission to perform this action.',
      status,
      'auth_expired',
      detail
    );
  }

  if (status === 404) {
    return new ApiError(
      detail || 'The requested credential was not found.',
      status,
      'not_found',
      detail
    );
  }

  if (status === 409) {
    return new ApiError(
      detail || 'An account with this email address already exists.',
      status,
      'conflict',
      detail
    );
  }

  if (status === 422) {
    return new ApiError(
      detail || 'Please check the entered fields and try again.',
      status,
      'validation',
      detail
    );
  }

  if (status >= 500) {
    return new ApiError(
      detail || 'The server encountered an error. Please try again in a moment.',
      status,
      'server',
      detail
    );
  }

  return new ApiError(
    detail || `Request failed with status ${status}.`,
    status,
    'http',
    detail
  );
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  body?: BodyInit | null;
  headers?: Record<string, string>;
  token?: string | null;
  signal?: AbortSignal;
  timeoutMs?: number;
  context?: 'health' | 'login' | 'signup' | 'vault' | 'master_password_op';
  expectNoContent?: boolean;
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const {
    method = 'GET',
    body,
    headers = {},
    token,
    signal: externalSignal,
    timeoutMs = REQUEST_TIMEOUT_MS,
    context = 'vault',
    expectNoContent = false,
  } = options;

  const controller = new AbortController();
  let didTimeout = false;

  const timeoutId = window.setTimeout(() => {
    didTimeout = true;
    controller.abort();
  }, timeoutMs);

  const onExternalAbort = () => {
    controller.abort();
  };

  if (externalSignal) {
    if (externalSignal.aborted) {
      window.clearTimeout(timeoutId);
      throw new ApiError('Request cancelled.', 0, 'aborted');
    }
    externalSignal.addEventListener('abort', onExternalAbort, { once: true });
  }

  const requestHeaders: Record<string, string> = {
    Accept: 'application/json',
    ...headers,
  };

  if (token) {
    requestHeaders.Authorization = `Bearer ${token}`;
  }

  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers: requestHeaders,
      body,
      signal: controller.signal,
    });

    if (response.status === 204 || expectNoContent) {
      if (!response.ok) {
        let errorDetail: string | undefined;
        try {
          const errorBody = await response.json();
          errorDetail = parseFastApiDetail(errorBody);
        } catch {
          // Ignore non-JSON error bodies
        }
        throw classifyHttpError(response.status, errorDetail, context);
      }
      return undefined as T;
    }

    const contentType = response.headers.get('content-type') || '';
    let parsedBody: unknown = null;

    if (contentType.includes('application/json')) {
      try {
        parsedBody = await response.json();
      } catch {
        parsedBody = null;
      }
    } else {
      const text = await response.text();
      if (text) {
        try {
          parsedBody = JSON.parse(text);
        } catch {
          parsedBody = { detail: text };
        }
      }
    }

    if (!response.ok) {
      const detail = parseFastApiDetail(parsedBody);
      throw classifyHttpError(response.status, detail, context);
    }

    return parsedBody as T;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }

    if (didTimeout) {
      throw new ApiError(
        'The server took too long to respond. It may still be waking up on Render — please try again.',
        0,
        'timeout'
      );
    }

    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new ApiError('Request cancelled.', 0, 'aborted');
    }

    throw new ApiError(
      'Unable to reach the server. Check your internet connection or verify the backend CORS settings and try again.',
      0,
      'network'
    );
  } finally {
    window.clearTimeout(timeoutId);
    if (externalSignal) {
      externalSignal.removeEventListener('abort', onExternalAbort);
    }
  }
}

export const api = {
  /**
   * Startup health check: GET /
   */
  healthCheck(signal?: AbortSignal, timeoutMs = 20_000): Promise<HealthResponse> {
    return request<HealthResponse>('/', {
      method: 'GET',
      context: 'health',
      signal,
      timeoutMs,
    });
  },

  /**
   * Register: POST /users/signup (application/json)
   */
  signup(email: string, password: string, signal?: AbortSignal): Promise<SignupResponse> {
    return request<SignupResponse>('/users/signup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: email.trim(), password }),
      context: 'signup',
      signal,
    });
  },

  /**
   * Login: POST /users/login (application/x-www-form-urlencoded with username field)
   */
  login(email: string, password: string, signal?: AbortSignal): Promise<LoginResponse> {
    const formData = new URLSearchParams();
    formData.set('username', email.trim());
    formData.set('password', password);

    return request<LoginResponse>('/users/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: formData,
      context: 'login',
      signal,
    });
  },

  /**
   * List or search credentials: GET /passwords/ or GET /passwords/?search=...
   */
  listCredentials(
    token: string,
    search?: string,
    signal?: AbortSignal
  ): Promise<CredentialSummary[]> {
    const trimmed = search?.trim();
    const query = trimmed ? `?search=${encodeURIComponent(trimmed)}` : '';
    return request<CredentialSummary[]>(`/passwords/${query}`, {
      method: 'GET',
      token,
      context: 'vault',
      signal,
    });
  },

  /**
   * Decrypt a credential: POST /passwords/{id}/decrypt
   */
  decryptCredential(
    token: string,
    id: number,
    masterPassword: string,
    signal?: AbortSignal
  ): Promise<DecryptedCredential> {
    return request<DecryptedCredential>(`/passwords/${id}/decrypt`, {
      method: 'POST',
      token,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ master_password: masterPassword }),
      context: 'master_password_op',
      signal,
    });
  },

  /**
   * Create a credential: POST /passwords/
   * Note: Returned encrypted password is intentionally ignored.
   */
  async createCredential(
    token: string,
    payload: CreateCredentialPayload,
    signal?: AbortSignal
  ): Promise<void> {
    await request<unknown>('/passwords/', {
      method: 'POST',
      token,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: payload.title.trim(),
        email: payload.email.trim(),
        password: payload.password,
        website_url: payload.website_url.trim(),
        master_password: payload.master_password,
      }),
      context: 'master_password_op',
      signal,
    });
  },

  /**
   * Update a credential: PUT /passwords/{id}
   * All five fields are required by the backend contract.
   */
  async updateCredential(
    token: string,
    id: number,
    payload: UpdateCredentialPayload,
    signal?: AbortSignal
  ): Promise<void> {
    await request<unknown>(`/passwords/${id}`, {
      method: 'PUT',
      token,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: payload.title.trim(),
        email: payload.email.trim(),
        password: payload.password,
        website_url: payload.website_url.trim(),
        master_password: payload.master_password,
      }),
      context: 'master_password_op',
      signal,
    });
  },

  /**
   * Delete a credential: DELETE /passwords/{id} (204 No Content)
   */
  async deleteCredential(token: string, id: number, signal?: AbortSignal): Promise<void> {
    await request<void>(`/passwords/${id}`, {
      method: 'DELETE',
      token,
      context: 'vault',
      expectNoContent: true,
      signal,
    });
  },
};
