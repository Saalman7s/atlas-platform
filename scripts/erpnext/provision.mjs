#!/usr/bin/env node
// scripts/erpnext/provision.mjs
//
// Idempotent ERPNext v16 provisioner for smart-org's project-management
// integration (SMO-M41 card 2). ESM, zero new deps, Node >= 22 global fetch.
//
// Usage:
//   node scripts/erpnext/provision.mjs --site <baseUrl> [--host <h>] [--dry-run]
//     [--webhook-url <url>] [--webhook-secret <s>] [--env-file <path>]
//     [--i-know-this-is-prod]
//
// See scripts/erpnext/README.md for env vars and the prod guard.

import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import {
  customFields,
  customDocPerms,
  ACTIVITY_TYPES,
  webhookDocs,
  EXPECTED_ROLES,
  PROD_HOST_MARKER,
} from './desired.mjs';

const REQUEST_TIMEOUT_MS = 8000;

export class ErpUnavailableError extends Error {}

function parseArgs(argv) {
  const out = {
    site: undefined,
    host: undefined,
    dryRun: false,
    webhookUrl: undefined,
    webhookSecret: undefined,
    envFile: undefined,
    iKnowThisIsProd: false,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    switch (arg) {
      case '--site':
        out.site = argv[++i];
        break;
      case '--host':
        out.host = argv[++i];
        break;
      case '--dry-run':
        out.dryRun = true;
        break;
      case '--webhook-url':
        out.webhookUrl = argv[++i];
        break;
      case '--webhook-secret':
        out.webhookSecret = argv[++i];
        break;
      case '--env-file':
        out.envFile = argv[++i];
        break;
      case '--i-know-this-is-prod':
        out.iKnowThisIsProd = true;
        break;
      default:
        throw new Error(`آرگومان ناشناخته: ${arg}`);
    }
  }
  return out;
}

// Minimal .env parser — KEY=VALUE per line, '#' comments, no interpolation.
// Never logs values (card: "هیچ secret چاپ نشود").
export function loadEnvFile(path) {
  if (!existsSync(path)) return {};
  const text = readFileSync(path, 'utf8');
  const vars = {};
  for (const rawLine of text.split('\n')) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq === -1) continue;
    const key = line.slice(0, eq).trim();
    let value = line.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    vars[key] = value;
  }
  return vars;
}

export function applyEnvFile(envFileArg) {
  const path = envFileArg ?? 'apps/smart-org/.env.local';
  if (!existsSync(path)) return;
  const vars = loadEnvFile(path);
  for (const [key, value] of Object.entries(vars)) {
    if (!(key in process.env)) process.env[key] = value;
  }
}

export function isProdTarget(site, host) {
  return (
    (site && site.includes(PROD_HOST_MARKER)) ||
    (host && host.includes(PROD_HOST_MARKER))
  );
}

export class ErpClient {
  constructor({ baseUrl, host, apiKey, apiSecret }) {
    this.baseUrl = baseUrl.replace(/\/$/, '');
    this.host = host;
    this.apiKey = apiKey;
    this.apiSecret = apiSecret;
  }

  async request(method, path, { query, body } = {}) {
    let url = `${this.baseUrl}${path}`;
    if (query) {
      const params = new URLSearchParams();
      for (const [k, v] of Object.entries(query)) {
        if (v === undefined) continue;
        params.set(k, typeof v === 'string' ? v : JSON.stringify(v));
      }
      const qs = params.toString();
      if (qs) url += `?${qs}`;
    }
    const headers = { 'Content-Type': 'application/json' };
    if (this.host) headers['Host'] = this.host;
    if (this.apiKey && this.apiSecret) {
      headers['Authorization'] = `token ${this.apiKey}:${this.apiSecret}`;
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    let res;
    try {
      res = await fetch(url, {
        method,
        headers,
        body: body !== undefined ? JSON.stringify(body) : undefined,
        signal: controller.signal,
      });
    } catch (err) {
      throw new ErpUnavailableError('ERP در دسترس نیست');
    } finally {
      clearTimeout(timer);
    }
    if (res.status === 502 || res.status === 504) {
      throw new ErpUnavailableError('ERP در دسترس نیست');
    }
    if (res.status === 404) return { status: 404, data: null };
    const text = await res.text();
    let json;
    try {
      json = text ? JSON.parse(text) : {};
    } catch {
      json = {};
    }
    if (!res.ok) {
      const message = json?.exception || json?.message || `HTTP ${res.status}`;
      throw new Error(`ERPNext ${method} ${path} شکست خورد: ${message}`);
    }
    return { status: res.status, data: json?.data ?? json };
  }

  getDoc(doctype, name) {
    return this.request('GET', `/api/resource/${encodeURIComponent(doctype)}/${encodeURIComponent(name)}`);
  }

  getList(doctype, { filters, fields } = {}) {
    return this.request('GET', `/api/resource/${encodeURIComponent(doctype)}`, {
      query: { filters, fields },
    });
  }

  createDoc(doctype, fields) {
    return this.request('POST', `/api/resource/${encodeURIComponent(doctype)}`, {
      body: fields,
    });
  }

  updateDoc(doctype, name, fields) {
    return this.request('PUT', `/api/resource/${encodeURIComponent(doctype)}/${encodeURIComponent(name)}`, {
      body: fields,
    });
  }
}

function diffFields(existing, desired) {
  const changed = {};
  for (const [key, value] of Object.entries(desired)) {
    if (existing?.[key] !== value) changed[key] = value;
  }
  return changed;
}

async function ensureCustomField(client, { dt, fieldname, fields }, dryRun, lines) {
  const name = `${dt}-${fieldname}`;
  const { status, data } = await client.getDoc('Custom Field', name);
  if (status === 404) {
    if (!dryRun) await client.createDoc('Custom Field', { dt, fieldname, ...fields });
    lines.push(`create Custom Field ${name}`);
    return 1;
  }
  const changed = diffFields(data, fields);
  if (Object.keys(changed).length === 0) {
    lines.push(`ok Custom Field ${name}`);
    return 0;
  }
  if (!dryRun) await client.updateDoc('Custom Field', name, changed);
  lines.push(`update Custom Field ${name}`);
  return 1;
}

async function ensureActivityType(client, activityType, dryRun, lines) {
  const { status } = await client.getDoc('Activity Type', activityType);
  if (status === 404) {
    if (!dryRun) await client.createDoc('Activity Type', { activity_type: activityType });
    lines.push(`create Activity Type ${activityType}`);
    return 1;
  }
  lines.push(`ok Activity Type ${activityType}`);
  return 0;
}

async function ensureWebhook(client, desired, dryRun, lines) {
  // `desired.name` is a fixed stable name like 'atlas-task-on-update'.
  // Frappe raises "Please set the document name" on insert if name is
  // absent; we locate by that fixed name, not by filter, so the lookup is
  // deterministic even when multiple webhooks share the same doctype.
  const label = desired.name ?? desired.webhook_doctype;
  const { status, data: existing } = await client.getDoc('Webhook', label);
  if (status === 404) {
    if (!dryRun) await client.createDoc('Webhook', desired);
    lines.push(`create Webhook ${label}`);
    return 1;
  }
  // Strip identity key — name is the lookup key, not a mutable field.
  const { name, ...rest } = desired;
  // webhook_secret is a Password field: Frappe returns it masked ("****…") on
  // read, so comparing it would report a change on every run. It is written on
  // create only; rotate it by deleting the Webhook doc and re-running.
  const { webhook_secret: _secret, ...comparable } = rest;
  const changed = diffFields(existing, comparable);
  if (Object.keys(changed).length === 0) {
    lines.push(`ok Webhook ${label}`);
    return 0;
  }
  if (!dryRun) await client.updateDoc('Webhook', label, changed);
  lines.push(`update Webhook ${label}`);
  return 1;
}

async function checkRoles(client, lines) {
  for (const role of EXPECTED_ROLES) {
    const { status } = await client.getDoc('Role', role);
    lines.push(`${status === 404 ? 'skip' : 'ok'} Role ${role}`);
  }
}

/**
 * Idempotent Custom DocPerm ensure.
 *
 * In Frappe v16 without developer-mode the standard way to add role permissions
 * is "Custom DocPerm" (frappe → Role Permissions Manager → "Add a New Rule").
 * Unlike DocPerm (child of DocType), Custom DocPerm is a first-class standalone
 * doctype that any user with "System Manager" can CRUD via REST.
 *
 * Key field: `document_type` (not `parent`).
 * Idempotency: check by (document_type, role, permlevel); if a matching row
 * already exists and all bits are correct → 0 changes.
 *
 * Card 16 requirement: read=1, select=1, everything else omitted (defaults 0).
 */
async function ensureDocPerm(client, { parent, role, permlevel, read, select }, dryRun, lines) {
  const label = `Custom DocPerm ${parent}/${role}/${permlevel}`;

  // `parent` is the Custom DocPerm field that holds the target DocType name.
  // `document_type` is an alias that is NOT present on the row — use `parent`.
  const { data: list } = await client.getList('Custom DocPerm', {
    filters: [
      ['parent', '=', parent],
      ['role', '=', role],
      ['permlevel', '=', permlevel],
    ],
    fields: ['name', 'parent', 'read', 'select'],
    limit: 5,
  });
  const existing = Array.isArray(list) ? list[0] : null;

  if (
    existing &&
    Number(existing.read) === Number(read) &&
    Number(existing.select) === Number(select)
  ) {
    lines.push(`ok ${label}`);
    return 0;
  }

  if (!dryRun) {
    if (existing) {
      const changed = {};
      if (Number(existing.read) !== Number(read)) changed.read = read;
      if (Number(existing.select) !== Number(select)) changed.select = select;
      await client.updateDoc('Custom DocPerm', existing.name, changed);
    } else {
      await client.createDoc('Custom DocPerm', {
        parent,
        role,
        permlevel,
        read,
        select,
      });
    }
  }
  lines.push(`${existing ? 'update' : 'create'} ${label}`);
  return 1;
}

export async function run(opts) {
  const { site, host, dryRun, webhookUrl, webhookSecret, apiKey, apiSecret } = opts;
  if (isProdTarget(site, host) && !opts.iKnowThisIsProd) {
    throw Object.assign(
      new Error(
        `هدف روی ${PROD_HOST_MARKER} (production) است؛ بی --i-know-this-is-prod اجرا نمی‌شود (کارت ۱۱ با تأیید سعید).`,
      ),
      { code: 'PROD_GUARD' },
    );
  }
  const client = new ErpClient({ baseUrl: site, host, apiKey, apiSecret });
  const lines = [];
  let changes = 0;

  for (const cf of customFields()) {
    changes += await ensureCustomField(client, cf, dryRun, lines);
  }
  for (const dp of customDocPerms()) {
    changes += await ensureDocPerm(client, dp, dryRun, lines);
  }
  for (const activityType of ACTIVITY_TYPES) {
    changes += await ensureActivityType(client, activityType, dryRun, lines);
  }
  if (webhookUrl) {
    for (const wh of webhookDocs({ webhookUrl, webhookSecret })) {
      changes += await ensureWebhook(client, wh, dryRun, lines);
    }
  } else {
    for (const wh of webhookDocs({ webhookUrl: '', webhookSecret: '' })) {
      lines.push(`skip Webhook ${wh.name}`);
    }
  }
  await checkRoles(client, lines);

  lines.push(`${changes} changes`);
  return { lines, changes };
}

async function main() {
  let args;
  try {
    args = parseArgs(process.argv.slice(2));
  } catch (err) {
    console.error(err.message);
    process.exitCode = 1;
    return;
  }
  applyEnvFile(args.envFile);

  const site = args.site ?? process.env.ERPNEXT_DEV_BASE_URL;
  const host = args.host ?? process.env.ERPNEXT_DEV_HOST;
  if (!site) {
    console.error('--site (یا env ERPNEXT_DEV_BASE_URL) لازم است.');
    process.exitCode = 1;
    return;
  }

  if (isProdTarget(site, host) && !args.iKnowThisIsProd) {
    console.error(
      `هدف روی ${PROD_HOST_MARKER} (production) است؛ بی --i-know-this-is-prod اجرا نمی‌شود (کارت ۱۱ با تأیید سعید).`,
    );
    process.exitCode = 2;
    return;
  }

  const webhookSecret = args.webhookSecret ?? process.env.ERPNEXT_WEBHOOK_SECRET;

  try {
    const { lines } = await run({
      site,
      host,
      dryRun: args.dryRun,
      webhookUrl: args.webhookUrl,
      webhookSecret,
      apiKey: process.env.ERPNEXT_PROVISIONER_KEY,
      apiSecret: process.env.ERPNEXT_PROVISIONER_SECRET,
      iKnowThisIsProd: args.iKnowThisIsProd,
    });
    console.log(lines.join('\n'));
  } catch (err) {
    if (err instanceof ErpUnavailableError) {
      console.error('ERP در دسترس نیست');
      process.exitCode = 1;
      return;
    }
    if (err.code === 'PROD_GUARD') {
      console.error(err.message);
      process.exitCode = 2;
      return;
    }
    console.error(err.message || String(err));
    process.exitCode = 1;
  }
}

const isMain = process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url;
if (isMain) {
  main();
}
