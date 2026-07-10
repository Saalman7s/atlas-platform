'use client';

import * as React from 'react';

/**
 * مثل useState معمولی، ولی مقدار را در sessionStorage مرورگر هم ذخیره می‌کند —
 * برای نگه‌داشتن فیلتر/مرتب‌سازی/صفحه‌بندی جداول DataGrid بین رفرش‌های صفحه (نه بین تب‌های جدا یا دستگاه‌های دیگر).
 * `key` باید یکتا و پایدار به‌ازای هر جدول باشد (مثلاً 'etebar:credits-table:sorting').
 */
export function usePersistedTableState<T>(key: string, initialValue: T): [T, React.Dispatch<React.SetStateAction<T>>] {
  const [value, setValue] = React.useState<T>(() => {
    if (typeof window === 'undefined') return initialValue;
    try {
      const stored = window.sessionStorage.getItem(key);
      return stored != null ? (JSON.parse(stored) as T) : initialValue;
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
    } catch (e) {
      return initialValue;
    }
  });

  React.useEffect(() => {
    try {
      window.sessionStorage.setItem(key, JSON.stringify(value));
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
    } catch (e) {
      // sessionStorage ممکن است در حالت خصوصی مرورگر در دسترس نباشد — نادیده گرفتن، فقط persistence از دست می‌رود
    }
  }, [key, value]);

  return [value, setValue];
}
