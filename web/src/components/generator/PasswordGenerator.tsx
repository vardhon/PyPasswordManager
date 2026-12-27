import { useCallback, useEffect, useState } from 'react';
import { ArrowUpRight, Check, Copy, RefreshCw } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import type { PasswordGeneratorOptions } from '../../types';
import {
  copyToClipboard,
  evaluatePasswordStrength,
  generateSecurePassword,
} from '../../utils/security';

interface PasswordGeneratorProps {
  /** When provided, renders an action button to insert the generated password into a credential form */
  onUsePassword?: (password: string) => void;
  useButtonLabel?: string;
  compact?: boolean;
}

const DEFAULT_OPTIONS: PasswordGeneratorOptions = {
  length: 20,
  uppercase: true,
  lowercase: true,
  numbers: true,
  symbols: true,
};

export function PasswordGenerator({
  onUsePassword,
  useButtonLabel = 'Use password',
  compact = false,
}: PasswordGeneratorProps) {
  const toast = useToast();
  const [options, setOptions] = useState<PasswordGeneratorOptions>(DEFAULT_OPTIONS);
  const [lengthInput, setLengthInput] = useState<string>(String(DEFAULT_OPTIONS.length));
  const [generated, setGenerated] = useState<string>(() =>
    generateSecurePassword(DEFAULT_OPTIONS)
  );
  const [copied, setCopied] = useState(false);

  const activeSetCount =
    Number(options.uppercase) +
    Number(options.lowercase) +
    Number(options.numbers) +
    Number(options.symbols);

  const regenerate = useCallback((nextOptions: PasswordGeneratorOptions) => {
    try {
      const value = generateSecurePassword(nextOptions);
      setGenerated(value);
      setCopied(false);
    } catch {
      // Guarded by disabling the last active toggle
    }
  }, []);

  // Reset copied check indicator after a moment
  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 1800);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const updateOption = (key: keyof Omit<PasswordGeneratorOptions, 'length'>) => {
    const nextValue = !options[key];
    // Prevent disabling all character sets
    if (!nextValue && activeSetCount <= 1) {
      toast.info('At least one character type must remain enabled.');
      return;
    }
    const nextOptions = { ...options, [key]: nextValue };
    setOptions(nextOptions);
    regenerate(nextOptions);
  };

  const handleLengthChange = (rawLength: number) => {
    const clamped = Math.min(64, Math.max(8, Math.round(rawLength)));
    setLengthInput(String(clamped));
    const nextOptions = { ...options, length: clamped };
    setOptions(nextOptions);
    regenerate(nextOptions);
  };

  const handleLengthInputChange = (rawValue: string) => {
    // Allow free editing (empty, single digit while typing 24, etc.)
    setLengthInput(rawValue);
    if (rawValue.trim() === '') return;
    const parsed = Number(rawValue);
    if (Number.isInteger(parsed) && parsed >= 8 && parsed <= 64) {
      const nextOptions = { ...options, length: parsed };
      setOptions(nextOptions);
      regenerate(nextOptions);
    }
  };

  const handleLengthInputBlur = () => {
    const parsed = Number(lengthInput);
    if (!Number.isFinite(parsed) || lengthInput.trim() === '') {
      setLengthInput(String(options.length));
      return;
    }
    const clamped = Math.min(64, Math.max(8, Math.round(parsed)));
    setLengthInput(String(clamped));
    if (clamped !== options.length) {
      const nextOptions = { ...options, length: clamped };
      setOptions(nextOptions);
      regenerate(nextOptions);
    }
  };

  const handleCopy = async () => {
    const ok = await copyToClipboard(generated);
    if (ok) {
      setCopied(true);
      toast.success('Copied generated password');
    } else {
      toast.error('Copy failed', 'Your browser blocked clipboard access.');
    }
  };

  const strength = evaluatePasswordStrength(generated);

  const strengthBarColors: Record<number, string> = {
    0: 'bg-[#d6dbe4] dark:bg-[#2a303d]',
    1: 'bg-red-500',
    2: 'bg-amber-500',
    3: 'bg-[#4c6ef5] dark:bg-[#5b7cfa]',
    4: 'bg-emerald-500',
  };

  const strengthTextColors: Record<number, string> = {
    0: 'text-[#6c7587] dark:text-[#8b95a8]',
    1: 'text-red-600 dark:text-red-400',
    2: 'text-amber-600 dark:text-amber-400',
    3: 'text-[#3b5bdb] dark:text-[#7c97ff]',
    4: 'text-emerald-600 dark:text-emerald-400',
  };

  const sliderPercent = ((options.length - 8) / (64 - 8)) * 100;

  return (
    <div className={compact ? 'space-y-4' : 'space-y-6'}>
      {/* Output display */}
      <div className="rounded-xl border border-[#e3e6ec] bg-white p-4 dark:border-[#242833] dark:bg-[#13161d]">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <output
              aria-live="polite"
              aria-label="Generated password"
              className="block break-all font-mono text-[15px] leading-relaxed tracking-wide text-[#111318] select-all sm:text-base dark:text-[#f1f3f5]"
            >
              {generated}
            </output>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={() => regenerate(options)}
              className="flex h-9 w-9 items-center justify-center rounded-lg text-[#5c6577] transition-colors hover:bg-[#f1f3f6] hover:text-[#111318] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4c6ef5] dark:text-[#9aa3b2] dark:hover:bg-[#1f2430] dark:hover:text-[#f1f3f5]"
              aria-label="Regenerate password"
              title="Regenerate password"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => {
                void handleCopy();
              }}
              className="flex h-9 w-9 items-center justify-center rounded-lg text-[#5c6577] transition-colors hover:bg-[#f1f3f6] hover:text-[#111318] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4c6ef5] dark:text-[#9aa3b2] dark:hover:bg-[#1f2430] dark:hover:text-[#f1f3f5]"
              aria-label="Copy generated password"
              title="Copy password"
            >
              {copied ? (
                <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              ) : (
                <Copy className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Strength meter */}
        <div className="mt-4 space-y-2 border-t border-[#eceff4] pt-3 dark:border-[#1f232e]">
          <div className="grid grid-cols-4 gap-1.5" aria-hidden="true">
            {[1, 2, 3, 4].map((segment) => (
              <div
                key={segment}
                className={`h-1 rounded-full transition-colors ${
                  segment <= strength.score
                    ? strengthBarColors[strength.score]
                    : 'bg-[#e3e6ec] dark:bg-[#242833]'
                }`}
              />
            ))}
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className={`font-medium ${strengthTextColors[strength.score]}`}>
              {strength.label}
            </span>
            <span className="font-mono tabular-nums text-[#6c7587] dark:text-[#8b95a8]">
              {strength.entropyBits} bits · {options.length} chars
            </span>
          </div>
        </div>
      </div>

      {/* Length control */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-3">
          <label
            htmlFor={compact ? 'gen-length-compact' : 'gen-length-main'}
            className="text-[13px] font-medium text-[#2c3340] dark:text-[#d5dce6]"
          >
            Password length
          </label>
          <input
            type="number"
            min={8}
            max={64}
            value={lengthInput}
            onChange={(e) => handleLengthInputChange(e.target.value)}
            onBlur={handleLengthInputBlur}
            aria-label="Password length value"
            className="h-8 w-16 rounded-md border border-[#d6dbe4] bg-white px-2 text-center font-mono text-xs tabular-nums text-[#111318] focus:border-[#4c6ef5] focus:outline-none focus:ring-2 focus:ring-[#4c6ef5]/20 dark:border-[#2a303d] dark:bg-[#0e1015] dark:text-[#f1f3f5] dark:focus:border-[#5b7cfa]"
          />
        </div>
        <input
          id={compact ? 'gen-length-compact' : 'gen-length-main'}
          type="range"
          min={8}
          max={64}
          step={1}
          value={options.length}
          onChange={(e) => handleLengthChange(Number(e.target.value))}
          style={{
            background: `linear-gradient(to right, #4c6ef5 ${sliderPercent}%, rgba(148,163,184,0.28) ${sliderPercent}%)`,
          }}
          className="vault-slider w-full cursor-pointer"
        />
        <div className="flex justify-between font-mono text-[11px] tabular-nums text-[#6c7587] dark:text-[#7c869a]">
          <span>8</span>
          <span>64</span>
        </div>
      </div>

      {/* Character toggles */}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {(
          [
            { key: 'uppercase', label: 'Uppercase', sample: 'A–Z' },
            { key: 'lowercase', label: 'Lowercase', sample: 'a–z' },
            { key: 'numbers', label: 'Numbers', sample: '0–9' },
            { key: 'symbols', label: 'Symbols', sample: '!@#$%' },
          ] as const
        ).map((item) => {
          const checked = options[item.key];
          return (
            <label
              key={item.key}
              className={`flex cursor-pointer items-center justify-between gap-3 rounded-lg border px-3.5 py-2.5 transition-colors ${
                checked
                  ? 'border-[#4c6ef5]/40 bg-[#4c6ef5]/6 dark:border-[#5b7cfa]/40 dark:bg-[#5b7cfa]/10'
                  : 'border-[#e3e6ec] bg-white hover:bg-[#f7f8fa] dark:border-[#242833] dark:bg-[#13161d] dark:hover:bg-[#191d26]'
              }`}
            >
              <div className="min-w-0">
                <span className="block text-[13px] font-medium text-[#111318] dark:text-[#f1f3f5]">
                  {item.label}
                </span>
                <span className="block font-mono text-[11px] text-[#6c7587] dark:text-[#8b95a8]">
                  {item.sample}
                </span>
              </div>
              <input
                type="checkbox"
                checked={checked}
                onChange={() => updateOption(item.key)}
                className="h-4 w-4 rounded border-[#cbd2de] accent-[#4c6ef5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4c6ef5] dark:border-[#394152] dark:accent-[#5b7cfa]"
              />
            </label>
          );
        })}
      </div>

      {/* Actions */}
      <div className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={() => {
            void handleCopy();
          }}
          className="inline-flex h-10 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-[#d6dbe4] bg-white px-4 text-sm font-medium text-[#111318] transition-colors hover:bg-[#f4f5f7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4c6ef5] dark:border-[#2a303d] dark:bg-[#15181f] dark:text-[#f1f3f5] dark:hover:bg-[#1c202a]"
        >
          {copied ? (
            <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
          ) : (
            <Copy className="h-4 w-4" aria-hidden="true" />
          )}
          <span>{copied ? 'Copied' : 'Copy password'}</span>
        </button>

        {onUsePassword && (
          <button
            type="button"
            onClick={() => onUsePassword(generated)}
            className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-[#4c6ef5] px-4 text-sm font-medium text-white transition-colors hover:bg-[#3b5bdb] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4c6ef5] dark:bg-[#5b7cfa] dark:hover:bg-[#4c6ef5]"
          >
            <span>{useButtonLabel}</span>
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>

      {!compact && (
        <p className="text-xs leading-relaxed text-[#6c7587] dark:text-[#7c869a]">
          Passwords are generated locally in your browser using{' '}
          <code className="font-mono text-[11px]">crypto.getRandomValues()</code> with unbiased
          character selection.
        </p>
      )}
    </div>
  );
}
