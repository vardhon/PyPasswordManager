export interface CredentialSummary {
  id: number;
  title: string;
  email: string;
  website_url: string;
}

export interface DecryptedCredential extends CredentialSummary {
  password: string;
}

export interface CreateCredentialPayload {
  title: string;
  email: string;
  password: string;
  website_url: string;
  master_password: string;
}

export interface UpdateCredentialPayload {
  title: string;
  email: string;
  password: string;
  website_url: string;
  master_password: string;
}

export interface SignupResponse {
  id: number;
  email: string;
  access_token: string;
  token_type: string;
}

export interface LoginResponse {
  access_token: string;
  token_type: string;
}

export interface HealthResponse {
  message?: string;
  status?: string;
  [key: string]: unknown;
}

export type ServerStatus = 'checking' | 'waking' | 'ready' | 'unreachable';

export type ThemeMode = 'dark' | 'light';

export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface ToastMessage {
  id: string;
  type: ToastType;
  title: string;
  description?: string;
}

export type PasswordStrengthLevel = 'weak' | 'fair' | 'good' | 'strong';

export interface PasswordGeneratorOptions {
  length: number;
  uppercase: boolean;
  lowercase: boolean;
  numbers: boolean;
  symbols: boolean;
}

export interface PasswordStrengthResult {
  level: PasswordStrengthLevel;
  label: string;
  score: number; // 1 to 4
  entropyBits: number;
}
