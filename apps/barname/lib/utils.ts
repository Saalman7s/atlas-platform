// منبع در core؛ این فایل فقط برای حفظ مسیر ایمپورت مصرف‌کننده‌ها است.
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export { formatRial as formatCurrency } from '@atlas/persian-text';
