// Source: vendor/metronic/metronic-tailwind-react-demos/i18n/format.ts
import i18n from 'i18next';

// Default currency, but you can make this dynamic as well.
const DEFAULT_CURRENCY = 'IRR';

/**
 * Get the current locale from i18n.
 * @returns Current locale string (e.g., 'fa-IR').
 */
const getCurrentLocale = (): string => {
  const lang = i18n.language || 'fa';
  if (lang === 'fa') return 'fa-IR';
  if (lang === 'ar') return 'ar-SA';
  return 'en-US';
};

/**
 * Format a date to localized format.
 */
export const formatDate = (date: Date | string): string => {
  const locale = getCurrentLocale();
  const parsedDate = typeof date === 'string' ? new Date(date) : date;
  return new Intl.DateTimeFormat(locale, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(parsedDate);
};

/**
 * Format a date and time to localized format.
 */
export const formatDateTime = (date: Date | string): string => {
  const locale = getCurrentLocale();
  const parsedDate = typeof date === 'string' ? new Date(date) : date;
  return new Intl.DateTimeFormat(locale, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
    hour12: false,
  }).format(parsedDate);
};

/**
 * Format time to localized format.
 */
export const formatTime = (date: Date | string): string => {
  const locale = getCurrentLocale();
  const parsedDate = typeof date === 'string' ? new Date(date) : date;
  return new Intl.DateTimeFormat(locale, {
    hour: 'numeric',
    minute: 'numeric',
    hour12: false,
  }).format(parsedDate);
};

/**
 * Format money to a localized currency string.
 */
export const formatMoney = (
  amount: number,
  currency: string = DEFAULT_CURRENCY,
): string => {
  const locale = getCurrentLocale();
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
  }).format(amount);
};
