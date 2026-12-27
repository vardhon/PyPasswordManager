import { ShieldCheck } from 'lucide-react';

interface BrandMarkProps {
  compact?: boolean;
}

export function BrandMark({ compact = false }: BrandMarkProps) {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#4c6ef5] text-white dark:bg-[#5b7cfa]">
        <ShieldCheck className="h-[18px] w-[18px]" strokeWidth={2.2} aria-hidden="true" />
      </div>
      {!compact && (
        <span className="truncate whitespace-nowrap text-[15px] font-semibold tracking-tight text-[#111318] dark:text-[#f1f3f5]">
          PyPasswordManager
        </span>
      )}
    </div>
  );
}
