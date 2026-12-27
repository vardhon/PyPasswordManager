import { AlertCircle, KeyRound, Plus, RefreshCw, Search, X } from 'lucide-react';
import type { CredentialSummary } from '../../types';
import { formatDisplayHost } from '../../utils/security';
import { SiteAvatar } from '../ui/SiteAvatar';

interface CredentialListProps {
  credentials: CredentialSummary[];
  totalCount: number;
  selectedId: number | null;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onSelect: (credential: CredentialSummary) => void;
  onAddNew: () => void;
  onRefresh: () => void;
  isLoading: boolean;
  isRefreshing: boolean;
  error: string | null;
}

export function CredentialList({
  credentials,
  totalCount,
  selectedId,
  searchQuery,
  onSearchChange,
  onSelect,
  onAddNew,
  onRefresh,
  isLoading,
  isRefreshing,
  error,
}: CredentialListProps) {
  const trimmedQuery = searchQuery.trim();
  const hasSearch = trimmedQuery.length > 0;

  return (
    <section
      aria-label="Saved credentials"
      className="flex h-full min-h-0 w-full flex-col border-r border-[#e3e6ec] bg-white dark:border-[#1f232d] dark:bg-[#111318]"
    >
      {/* Search + Add toolbar */}
      <div className="flex shrink-0 items-center gap-2 border-b border-[#e3e6ec] px-3.5 py-3 dark:border-[#1f232d]">
        <div className="relative min-w-0 flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#7a8395] dark:text-[#6f788a]"
            aria-hidden="true"
          />
          <input
            type="text"
            role="searchbox"
            autoComplete="off"
            spellCheck={false}
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search titles or sites..."
            aria-label="Search credentials by title or website URL"
            className="block h-9 w-full rounded-lg border border-[#e3e6ec] bg-[#f4f5f7] pr-8 pl-9 text-[13px] text-[#111318] placeholder-[#7a8395] transition-colors focus:border-[#4c6ef5] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#4c6ef5]/20 dark:border-[#242833] dark:bg-[#0c0d10] dark:text-[#f1f3f5] dark:placeholder-[#656e80] dark:focus:border-[#5b7cfa] dark:focus:bg-[#15181f] dark:focus:ring-[#5b7cfa]/20"
          />
          {hasSearch && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="absolute top-1/2 right-1.5 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded text-[#6c7587] transition-colors hover:bg-[#e3e6ec] hover:text-[#111318] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4c6ef5] dark:text-[#8b95a8] dark:hover:bg-[#232836] dark:hover:text-[#f1f3f5]"
              aria-label="Clear search"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={onAddNew}
          className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-[#4c6ef5] px-3 text-[13px] font-medium text-white transition-colors hover:bg-[#3b5bdb] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4c6ef5] dark:bg-[#5b7cfa] dark:hover:bg-[#4c6ef5]"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Add</span>
        </button>
      </div>

      {/* Count + explicit refresh control */}
      <div className="flex shrink-0 items-center justify-between gap-2 px-4 py-2 text-xs text-[#6c7587] dark:text-[#7f889c]">
        <span className="min-w-0 truncate tabular-nums">
          {isLoading
            ? 'Loading credentials...'
            : hasSearch
              ? `${credentials.length} of ${totalCount} ${totalCount === 1 ? 'item' : 'items'}`
              : `${credentials.length} ${credentials.length === 1 ? 'item' : 'items'}`}
        </span>
        <button
          type="button"
          onClick={onRefresh}
          disabled={isLoading || isRefreshing}
          className="inline-flex h-6 shrink-0 items-center gap-1 rounded px-1.5 text-[11px] font-medium text-[#5c6577] transition-colors hover:bg-[#f1f3f6] hover:text-[#111318] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4c6ef5] disabled:cursor-not-allowed disabled:opacity-50 dark:text-[#8b95a8] dark:hover:bg-[#1a1e27] dark:hover:text-[#f1f3f5]"
          aria-label="Refresh credentials"
          title="Refresh credentials from server"
        >
          <RefreshCw
            className={`h-3 w-3 ${isRefreshing ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          <span>{isRefreshing ? 'Refreshing' : 'Refresh'}</span>
        </button>
      </div>

      {/* List content */}
      <div className="vault-scroll min-h-0 flex-1 overflow-y-auto px-2 pb-3">
        {isLoading ? (
          <div className="space-y-1.5 px-1.5 pt-1" aria-busy="true" aria-label="Loading vault items">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="flex animate-pulse items-center gap-3 rounded-lg px-2.5 py-2.5"
              >
                <div className="h-9 w-9 shrink-0 rounded-lg bg-[#eceff4] dark:bg-[#1c202a]" />
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="h-3.5 w-2/5 rounded bg-[#eceff4] dark:bg-[#1c202a]" />
                  <div className="h-3 w-4/5 rounded bg-[#f1f3f6] dark:bg-[#171a22]" />
                </div>
              </div>
            ))}
          </div>
        ) : error && totalCount === 0 ? (
          <div className="flex flex-col items-center justify-center px-5 py-12 text-center">
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-red-50 text-red-600 dark:bg-red-500/12 dark:text-red-400">
              <AlertCircle className="h-5 w-5" aria-hidden="true" />
            </div>
            <p className="text-sm font-medium text-[#111318] dark:text-[#f1f3f5]">
              Failed to load credentials
            </p>
            <p className="mt-1 text-xs leading-relaxed text-[#5c6577] dark:text-[#9aa3b2]">
              {error}
            </p>
            <button
              type="button"
              onClick={onRefresh}
              className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#d6dbe4] bg-white px-3.5 text-xs font-medium text-[#111318] transition-colors hover:bg-[#f4f5f7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4c6ef5] dark:border-[#2a303d] dark:bg-[#15181f] dark:text-[#f1f3f5] dark:hover:bg-[#1c202a]"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Retry</span>
            </button>
          </div>
        ) : (
          <>
            {error && (
              <div
                role="alert"
                className="mx-1.5 mb-2 flex items-start justify-between gap-2 rounded-lg border border-amber-300/70 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200"
              >
                <span className="min-w-0 leading-relaxed">{error}</span>
                <button
                  type="button"
                  onClick={onRefresh}
                  className="shrink-0 font-medium underline underline-offset-2"
                >
                  Retry
                </button>
              </div>
            )}

            {credentials.length === 0 ? (
              <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
                <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-[#f1f3f6] text-[#6c7587] dark:bg-[#191d26] dark:text-[#8b95a8]">
                  {hasSearch ? (
                    <Search className="h-5 w-5" aria-hidden="true" />
                  ) : (
                    <KeyRound className="h-5 w-5" aria-hidden="true" />
                  )}
                </div>
                <p className="text-sm font-medium text-[#111318] dark:text-[#f1f3f5]">
                  {hasSearch ? 'No matching credentials' : 'Your vault is empty'}
                </p>
                <p className="mt-1 max-w-[240px] text-xs leading-relaxed text-[#5c6577] dark:text-[#9aa3b2]">
                  {hasSearch
                    ? `Nothing matched “${trimmedQuery}”. Try a different title or website.`
                    : 'Add your first login to store its details and encrypted password.'}
                </p>
                {hasSearch ? (
                  <button
                    type="button"
                    onClick={() => onSearchChange('')}
                    className="mt-4 inline-flex h-9 items-center rounded-lg border border-[#d6dbe4] bg-white px-3.5 text-xs font-medium text-[#111318] transition-colors hover:bg-[#f4f5f7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4c6ef5] dark:border-[#2a303d] dark:bg-[#15181f] dark:text-[#f1f3f5] dark:hover:bg-[#1c202a]"
                  >
                    Clear search
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onAddNew}
                    className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#4c6ef5] px-3.5 text-xs font-medium text-white transition-colors hover:bg-[#3b5bdb] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4c6ef5] dark:bg-[#5b7cfa] dark:hover:bg-[#4c6ef5]"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Add credential</span>
                  </button>
                )}
              </div>
            ) : (
              <ul role="listbox" aria-label="Credentials" className="space-y-0.5">
                {credentials.map((item) => {
                  const isSelected = item.id === selectedId;
                  const host = formatDisplayHost(item.website_url);

                  return (
                    <li key={item.id} role="option" aria-selected={isSelected}>
                      <button
                        type="button"
                        onClick={() => onSelect(item)}
                        className={`flex w-full items-center gap-3 rounded-lg px-2.5 py-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4c6ef5] ${
                          isSelected
                            ? 'bg-[#4c6ef5]/10 text-[#111318] dark:bg-[#5b7cfa]/15 dark:text-[#f1f3f5]'
                            : 'text-[#111318] hover:bg-[#f4f5f7] dark:text-[#e6e9ef] dark:hover:bg-[#181b23]'
                        }`}
                      >
                        <SiteAvatar title={item.title || host} size="sm" />
                        <div className="min-w-0 flex-1">
                          <p
                            className={`truncate text-[13.5px] font-medium ${
                              isSelected
                                ? 'text-[#2842b8] dark:text-[#b8c6ff]'
                                : 'text-[#111318] dark:text-[#f1f3f5]'
                            }`}
                          >
                            {item.title}
                          </p>
                          <p className="mt-0.5 truncate text-xs text-[#5c6577] dark:text-[#8b95a8]">
                            <span>{item.email}</span>
                            <span className="mx-1.5 opacity-50" aria-hidden="true">
                              ·
                            </span>
                            <span>{host}</span>
                          </p>
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </>
        )}
      </div>
    </section>
  );
}
