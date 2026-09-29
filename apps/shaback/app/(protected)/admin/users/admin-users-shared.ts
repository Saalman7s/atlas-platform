// Shared helpers used by both the users list (content.tsx) and the user
// detail page ([userId]/content.tsx). Kept intentionally tiny — anything
// page-specific belongs in that page's own components/ directory.

import type { TFunction } from 'i18next';

/**
 * Build a 2-letter avatar fallback from a user's name, or the last 2 digits
 * of their phone number if no name is set.
 */
export function getInitials(name: string | null | undefined, phone: string, t: TFunction): string {
  if (name) {
    const parts = name.trim().split(' ');
    return parts.length >= 2
      ? (parts[0][0] + parts[1][0]).toUpperCase()
      : (parts[0][0] || t('admin.users.shared.unknownInitial')).toUpperCase();
  }
  return phone.slice(-2);
}

/**
 * Extract the FastAPI `detail` error message from an axios error, falling
 * back to a caller-provided Persian message.
 */
export function getApiErrorMessage(err: unknown, fallback: string): string {
  return (
    (err as { response?: { data?: { detail?: string } } })?.response?.data
      ?.detail || fallback
  );
}
