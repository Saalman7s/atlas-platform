// scripts/erpnext/lab-seed/apply-helpers.mjs
//
// Shared idempotent-ensure helpers for sections/*.mjs `apply()` functions.
// Built on the same ErpClient as provision.mjs (imported, not copied).
// These are exercised against a real site only by the next card (live
// run); this card's selftest covers the pure plan builders instead — see
// lab-seed/README.md "برای اجرای زنده بسنج" for what to double-check then.

// Generic "look up by filter, create if missing" for master/non-transactional
// docs. `key.filters` must be selective enough to match at most one doc —
// callers pass the field(s) that hold the LABSEED stable identity.
export async function ensureByFilter(client, doctype, { filters, fields, create, label }, dryRun, lines) {
  const { data: list } = await client.getList(doctype, {
    filters,
    fields: fields ?? ['name'],
  });
  const existing = Array.isArray(list) ? list[0] : null;
  if (existing) {
    lines.push(`ok ${doctype} ${label}`);
    return { changes: 0, name: existing.name, doc: existing };
  }
  if (dryRun) {
    lines.push(`create ${doctype} ${label}`);
    return { changes: 1, name: undefined, doc: null };
  }
  const { data } = await client.createDoc(doctype, create);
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
  await client.request('POST', '/api/method/frappe.client.submit', {
    body: { doc: JSON.stringify({ doctype, name }) },
  });
  lines.push(`submit ${doctype} ${label ?? name}`);
}

// Create-if-missing for a transactional doc identified by a stable key
// stored in one text field (e.g. Journal Entry.user_remark, Sales
// Invoice.remarks) — the pattern every LABSEED:<kind>:<n> key uses.
export async function ensureTransactional(client, doctype, { key, keyField, create, submit }, dryRun, lines) {
  const { data: list } = await client.getList(doctype, {
    filters: [[keyField, 'like', `%${key}%`]],
    fields: ['name', 'docstatus'],
  });
  const existing = Array.isArray(list) ? list[0] : null;
  if (existing) {
    lines.push(`ok ${doctype} ${key}`);
    return { changes: 0, name: existing.name };
  }
  if (dryRun) {
    lines.push(`create ${doctype} ${key}`);
    return { changes: 1, name: undefined };
  }
  const { data } = await client.createDoc(doctype, { ...create, [keyField]: create[keyField] ?? key });
  if (submit) await submitDoc(client, doctype, data.name, dryRun, lines, key);
  lines.push(`create ${doctype} ${key}`);
  return { changes: 1, name: data?.name };
}
