// scripts/erpnext/lab-seed/apply-helpers.mjs
//
// Shared idempotent-ensure helpers for sections/*.mjs `apply()` functions.
// Built on the same ErpClient as provision.mjs (imported, not copied).
// These are exercised against a real site only by the next card (live
// run); this card's selftest covers the pure plan builders instead — see
// lab-seed/README.md "برای اجرای زنده بسنج" for what to double-check then.

import { ErpUnavailableError } from '../provision.mjs';

// ErpClient.request already turns 502/504 and network failures into
// ErpUnavailableError, but not 429/503 — those fall through to the generic
// `ERPNext ${method} ${path} شکست خورد: ...` Error, so this also matches
// the status code inside that message. One retrying wrapper around the one
// place section 04's apply() calls the network per document, exponential
// backoff, so a flaky erp-lab mid-run doesn't fail the whole ~280-document
// batch over one transient hiccup.
const RETRY_DELAYS_MS = [500, 1500, 4000];
const RETRYABLE_STATUS_RE = /\b(429|502|503|504)\b/;

export function isRetryableError(err) {
  return err instanceof ErpUnavailableError || RETRYABLE_STATUS_RE.test(err?.message ?? '');
}

export async function withRetry(fn) {
  for (let attempt = 0; ; attempt += 1) {
    try {
      return await fn();
    } catch (err) {
      if (attempt >= RETRY_DELAYS_MS.length || !isRetryableError(err)) throw err;
      await new Promise((resolve) => setTimeout(resolve, RETRY_DELAYS_MS[attempt]));
    }
  }
}

// Generic "look up by filter, create if missing" for master/non-transactional
// docs. `key.filters` must be selective enough to match at most one doc —
// callers pass the field(s) that hold the LABSEED stable identity.
export async function ensureByFilter(client, doctype, { filters, fields, create, label }, dryRun, lines) {
  const { data: list } = await withRetry(() => client.getList(doctype, {
    filters,
    fields: fields ?? ['name'],
  }));
  const existing = Array.isArray(list) ? list[0] : null;
  if (existing) {
    lines.push(`ok ${doctype} ${label}`);
    return { changes: 0, name: existing.name, doc: existing };
  }
  if (dryRun) {
    lines.push(`create ${doctype} ${label}`);
    return { changes: 1, name: undefined, doc: null };
  }
  const { data } = await withRetry(() => client.createDoc(doctype, create));
  lines.push(`create ${doctype} ${label}`);
  return { changes: 1, name: data?.name, doc: data };
}

// Submit a transactional doc (docstatus 0 -> 1) via Frappe's documented
// generic submit method, so lab-seed does not need per-doctype submit
// endpoints. Real ERPNext always returns the submitted doc; callers should
// not retry a submit that already happened (ensure* checks docstatus first).
export async function submitDoc(client, doctype, name, dryRun, lines, label) {
  if (dryRun) {
    lines.push(`submit ${doctype} ${label ?? name}`);
    return;
  }
  await withRetry(() => client.request('POST', '/api/method/frappe.client.submit', {
    body: { doc: JSON.stringify({ doctype, name }) },
  }));
  lines.push(`submit ${doctype} ${label ?? name}`);
}

// Create-if-missing for a transactional doc identified by a stable key
// stored in one text field (e.g. Journal Entry.user_remark, Sales
// Invoice.remarks) — the pattern every LABSEED:<kind>:<n> key uses.
//
// A doc found with docstatus 0 (draft) when `submit` was requested means a
// previous run died between create and submit (network drop, 429, the
// process being killed) — finish it rather than leaving it dangling or
// blindly creating a second doc with the same key (the `like` lookup below
// would then start matching two docs and pick whichever sorts first).
export async function ensureTransactional(client, doctype, { key, keyField, create, submit }, dryRun, lines) {
  const { data: list } = await withRetry(() => client.getList(doctype, {
    filters: [[keyField, 'like', `%${key}%`]],
    fields: ['name', 'docstatus'],
  }));
  const existing = Array.isArray(list) ? list[0] : null;
  if (existing) {
    if (submit && existing.docstatus === 0) {
      await submitDoc(client, doctype, existing.name, dryRun, lines, key);
      return { changes: 1, name: existing.name };
    }
    lines.push(`ok ${doctype} ${key}`);
    return { changes: 0, name: existing.name };
  }
  if (dryRun) {
    lines.push(`create ${doctype} ${key}`);
    return { changes: 1, name: undefined };
  }
  const { data } = await withRetry(() => client.createDoc(doctype, { ...create, [keyField]: create[keyField] ?? key }));
  if (submit) await submitDoc(client, doctype, data.name, dryRun, lines, key);
  lines.push(`create ${doctype} ${key}`);
  return { changes: 1, name: data?.name };
}
