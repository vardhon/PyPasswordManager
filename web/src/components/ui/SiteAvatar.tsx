import { getAvatarTintClass, getMonogram } from '../../utils/security';

interface SiteAvatarProps {
  title: string;
  size?: 'sm' | 'md' | 'lg';
}

const sizeClasses = {
  sm: 'h-9 w-9 text-xs rounded-lg',
  md: 'h-10 w-10 text-xs rounded-lg',
  lg: 'h-12 w-12 text-sm rounded-xl',
};

export function SiteAvatar({ title, size = 'md' }: SiteAvatarProps) {
  const monogram = getMonogram(title);
  const tint = getAvatarTintClass(title || 'vault');

  return (
    <div
      className={`flex shrink-0 items-center justify-center font-semibold tracking-wide select-none ${sizeClasses[size]} ${tint}`}
      aria-hidden="true"
    >
      {monogram}
    </div>
  );
}
