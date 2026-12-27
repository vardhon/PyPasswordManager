import type { PasswordGeneratorOptions, PasswordStrengthResult } from '../types';

const UPPERCASE_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const LOWERCASE_CHARS = 'abcdefghijklmnopqrstuvwxyz';
const NUMBER_CHARS = '0123456789';
const SYMBOL_CHARS = '!@#$%^&*()-_=+[]{}|;:,.<>?';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * Validates an email address format on the client before submitting.
 */
export function isValidEmail(email: string): boolean {
  return EMAIL_PATTERN.test(email.trim());
}

/**
 * Returns a validated http/https URL string or null if unsafe or malformed.
 * Explicitly blocks javascript:, data:, vbscript:, file:, and other unsafe schemes.
 */
export function getSafeHttpUrl(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return null;
  }

  // Reject any explicit non-http(s) scheme immediately
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        return parsed.toString();
      }
      return null;
    } catch {
      return null;
    }
  }

  // Reject protocol-relative URLs or whitespace/control strings
  if (trimmed.startsWith('//') || /\s/.test(trimmed)) {
    return null;
  }

  // Require at least a domain dot or localhost-like hostname when adding https://
  if (!trimmed.includes('.') && !trimmed.startsWith('localhost')) {
    return null;
  }

  try {
    const parsed = new URL(`https://${trimmed}`);
    if (parsed.protocol === 'https:' && parsed.hostname.length > 0) {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Normalizes a website URL for form submission when valid.
 */
export function normalizeWebsiteUrlForSubmit(rawUrl: string): string | null {
  return getSafeHttpUrl(rawUrl);
}

/**
 * Extracts a clean display hostname from a credential website URL.
 */
export function formatDisplayHost(rawUrl: string): string {
  const safe = getSafeHttpUrl(rawUrl);
  if (!safe) {
    return rawUrl.trim() || 'No website';
  }
  try {
    const parsed = new URL(safe);
    return parsed.hostname.replace(/^www\./i, '');
  } catch {
    return rawUrl.trim();
  }
}

/**
 * Generates an unbiased random integer in [0, max) using Web Crypto rejection sampling.
 */
function getSecureRandomInt(max: number): number {
  if (!Number.isInteger(max) || max <= 0 || max > 0xffffffff) {
    throw new Error('Invalid random upper bound');
  }
  const limit = Math.floor(0x100000000 / max) * max;
  const buffer = new Uint32Array(1);
  let value = 0;

  do {
    crypto.getRandomValues(buffer);
    value = buffer[0];
  } while (value >= limit);

  return value % max;
}

/**
 * Performs an unbiased Fisher-Yates shuffle using Web Crypto randomness.
 */
function secureShuffle(chars: string[]): string[] {
  const arr = [...chars];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = getSecureRandomInt(i + 1);
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

/**
 * Generates a cryptographically strong password using crypto.getRandomValues().
 * Guarantees at least one character from each selected character set.
 */
export function generateSecurePassword(options: PasswordGeneratorOptions): string {
  const length = Math.min(64, Math.max(8, Math.floor(options.length)));
  const selectedSets: string[] = [];

  if (options.uppercase) selectedSets.push(UPPERCASE_CHARS);
  if (options.lowercase) selectedSets.push(LOWERCASE_CHARS);
  if (options.numbers) selectedSets.push(NUMBER_CHARS);
  if (options.symbols) selectedSets.push(SYMBOL_CHARS);

  if (selectedSets.length === 0) {
    throw new Error('Select at least one character type.');
  }

  const combinedPool = selectedSets.join('');
  const result: string[] = [];

  // Ensure each selected character class appears at least once
  for (const charset of selectedSets) {
    if (result.length < length) {
      result.push(charset[getSecureRandomInt(charset.length)]);
    }
  }

  // Fill the remainder from the combined pool
  while (result.length < length) {
    result.push(combinedPool[getSecureRandomInt(combinedPool.length)]);
  }

  return secureShuffle(result).join('');
}

/**
 * Evaluates password entropy and returns a simple strength assessment.
 */
export function evaluatePasswordStrength(password: string): PasswordStrengthResult {
  if (!password) {
    return { level: 'weak', label: 'Empty', score: 0, entropyBits: 0 };
  }

  let poolSize = 0;
  if (/[a-z]/.test(password)) poolSize += 26;
  if (/[A-Z]/.test(password)) poolSize += 26;
  if (/[0-9]/.test(password)) poolSize += 10;
  if (/[^a-zA-Z0-9]/.test(password)) poolSize += 30;

  if (poolSize === 0) poolSize = 26;

  const entropyBits = Math.round(password.length * Math.log2(poolSize));

  if (entropyBits < 42 || password.length < 8) {
    return { level: 'weak', label: 'Weak', score: 1, entropyBits };
  }
  if (entropyBits < 64) {
    return { level: 'fair', label: 'Fair', score: 2, entropyBits };
  }
  if (entropyBits < 92) {
    return { level: 'good', label: 'Good', score: 3, entropyBits };
  }
  return { level: 'strong', label: 'Strong', score: 4, entropyBits };
}

/**
 * Generates deterministic monogram initials and subtle color bucket from a credential title.
 */
export function getMonogram(title: string, fallback = 'PM'): string {
  const clean = title.trim();
  if (!clean) return fallback;
  const words = clean.split(/[\s._-]+/).filter(Boolean);
  if (words.length >= 2) {
    return `${words[0][0]}${words[1][0]}`.toUpperCase();
  }
  return clean.slice(0, 2).toUpperCase();
}

export function getAvatarTintClass(seed: string): string {
  const palettes = [
    'bg-blue-500/12 text-blue-700 dark:bg-blue-500/18 dark:text-blue-300',
    'bg-indigo-500/12 text-indigo-700 dark:bg-indigo-500/18 dark:text-indigo-300',
    'bg-violet-500/12 text-violet-700 dark:bg-violet-500/18 dark:text-violet-300',
    'bg-sky-500/12 text-sky-700 dark:bg-sky-500/18 dark:text-sky-300',
    'bg-teal-500/12 text-teal-700 dark:bg-teal-500/18 dark:text-teal-300',
    'bg-slate-500/12 text-slate-700 dark:bg-slate-500/20 dark:text-slate-200',
  ];
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return palettes[hash % palettes.length];
}

/**
 * Safely copies text to the clipboard using Clipboard API with textarea fallback.
 */
export async function copyToClipboard(text: string): Promise<boolean> {
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to execCommand fallback
    }
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', 'true');
    textarea.style.position = 'fixed';
    textarea.style.top = '-9999px';
    textarea.style.left = '-9999px';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

/**
 * Generates a short unique ID for UI toast entries.
 */
export function createUiId(): string {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}
