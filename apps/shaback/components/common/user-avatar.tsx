'use client';

import { useState } from 'react';
import { UserCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

const COLOR_PALETTE = [
  'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
  'bg-violet-100 text-violet-700 dark:bg-violet-900/30 dark:text-violet-400',
  'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
  'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
  'bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400',
  'bg-cyan-100 text-cyan-700 dark:bg-cyan-900/30 dark:text-cyan-400',
  'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400',
  'bg-teal-100 text-teal-700 dark:bg-teal-900/30 dark:text-teal-400',
];

function getColorClass(name: string): string {
  if (!name) return COLOR_PALETTE[0];
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return COLOR_PALETTE[Math.abs(hash) % COLOR_PALETTE.length];
}

function getInitials(name?: string | null, phone?: string | null): string {
  const displayName = name || phone;
  if (!displayName) return '؟';
  
  const parts = displayName.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
}

const SIZE_MAP = {
  xs: { container: 'size-6', text: 'text-[10px]', icon: 16 },
  sm: { container: 'size-8', text: 'text-xs', icon: 20 },
  md: { container: 'size-10', text: 'text-sm', icon: 24 },
  lg: { container: 'size-16', text: 'text-xl', icon: 40 },
  xl: { container: 'size-[100px]', text: 'text-3xl', icon: 60 },
};

interface UserAvatarProps {
  name?: string | null;
  phone?: string | null;
  src?: string | null;
  size?: keyof typeof SIZE_MAP;
  status?: 'online' | 'offline' | 'away' | null;
  className?: string;
  ringClassName?: string;
  alt?: string;
  showIcon?: boolean; // اگر true باشد، آیکون نمایش می‌دهد به جای initials
}

const STATUS_COLOR = {
  online: 'bg-green-500',
  offline: 'bg-gray-400',
  away: 'bg-amber-400',
};

const STATUS_RING_MAP = {
  xs: { ring: 'size-2 ring-1', ringOffset: '-bottom-0.5 -end-0.5' },
  sm: { ring: 'size-2.5 ring-1', ringOffset: 'bottom-0 end-0' },
  md: { ring: 'size-3 ring-2', ringOffset: 'bottom-0.5 end-0.5' },
  lg: { ring: 'size-3.5 ring-2', ringOffset: 'bottom-1 end-0' },
  xl: { ring: 'size-4 ring-2', ringOffset: 'bottom-1 end-1' },
};

/**
 * کامپوننت یکپارچه برای نمایش آواتار کاربر
 * - اگر src موجود باشد، تصویر نمایش داده می‌شود
 * - اگر src موجود نباشد و showIcon=true، آیکون UserCircle نمایش داده می‌شود
 * - اگر src موجود نباشد و showIcon=false، initials با رنگ‌های متنوع نمایش داده می‌شود
 * - در صورت خطا در بارگذاری تصویر، به fallback می‌رود
 */
export function UserAvatar({
  name,
  phone,
  src,
  size = 'md',
  status,
  className,
  ringClassName,
  alt = 'avatar',
  showIcon = false,
}: UserAvatarProps) {
  const s = SIZE_MAP[size];
  const colorClass = getColorClass(name || phone || '');
  const initials = getInitials(name, phone);
  const [imageError, setImageError] = useState(false);

  const showImage = src && !imageError;

  return (
    <div className={cn('relative shrink-0 rounded-full overflow-hidden', s.container, className)}>
      {showImage ? (
        <img
          src={src}
          alt={alt}
          className={cn('rounded-full object-cover w-full h-full', ringClassName)}
          onError={() => setImageError(true)}
        />
      ) : showIcon ? (
        <div
          className={cn(
            'rounded-full w-full h-full flex items-center justify-center',
            colorClass,
            ringClassName,
          )}
        >
          <UserCircle size={s.icon} className="text-current" />
        </div>
      ) : (
        <div
          className={cn(
            'rounded-full w-full h-full flex items-center justify-center font-bold select-none',
            s.text,
            colorClass,
            ringClassName,
          )}
        >
          {initials}
        </div>
      )}

      {status && (
        <span
          className={cn(
            'absolute rounded-full ring-white dark:ring-gray-900',
            STATUS_RING_MAP[size].ring,
            STATUS_RING_MAP[size].ringOffset,
            STATUS_COLOR[status],
          )}
        />
      )}
    </div>
  );
}
