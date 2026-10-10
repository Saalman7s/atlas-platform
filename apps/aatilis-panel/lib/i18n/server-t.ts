import faMessages from '@/i18n/messages/fa.json';

// Synchronous, context-free translation for SERVER-rendered public pages
// (app/(public)/**). The panel's react-i18next instance lives in the 'use client'
// providers/i18n-provider.tsx, so it cannot be used where the HTML must be rendered on
// the server for SEO, nor in `metadata` (evaluated outside the component tree).
// Both read the same catalog (i18n/messages/fa.json), so there is still one source of
// copy. Only `fa` is served here: the public site is Persian-only and the panel's
// fallbackLng is `fa` too. Do not import react-i18next in this file.

const warned = new Set<string>();

function warnOnce(key: string, reason: string) {
  if (warned.has(key)) return;
  warned.add(key);
  console.warn(`[server-t] ${reason}: "${key}"`);
}

/** Look up a dotted path (array indexes allowed: `landing.faq.items.0.q`). Returns the key itself when missing. */
export function t(key: string): string {
  let node: unknown = faMessages;
  for (const part of key.split('.')) {
    if (node === null || typeof node !== 'object' || !Object.hasOwn(node, part)) {
      warnOnce(key, 'missing key');
      return key;
    }
    node = (node as Record<string, unknown>)[part];
  }
  if (typeof node !== 'string') {
    warnOnce(key, 'key is not a string');
    return key;
  }
  return node;
}

/** Number of entries under an array/object key — lets components iterate catalog lists. */
export function tCount(key: string): number {
  let node: unknown = faMessages;
  for (const part of key.split('.')) {
    if (node === null || typeof node !== 'object' || !Object.hasOwn(node, part)) return 0;
    node = (node as Record<string, unknown>)[part];
  }
  return Array.isArray(node) ? node.length : 0;
}
