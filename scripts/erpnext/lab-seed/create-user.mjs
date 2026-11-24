#!/usr/bin/env node
// scripts/erpnext/lab-seed/create-user.mjs
//
// SMO-M68 — one tech01@aatilis.ir System User on erp-lab with every role the
// accounting + CRM evaluation needs. The generated password is never
// printed, logged, or passed as a CLI argument anywhere — it is written
// once, directly, into a 0600 file under ~/داده, and that file is the only
// place it ever exists outside erp-lab's own database.
//
// Usage:
//   node scripts/erpnext/lab-seed/create-user.mjs --site <baseUrl> [--host <h>]
//     [--public-url <url>] [--rotate] [--env-file <path>]
//
// Same prod guard as index.mjs: only an erp-lab target is accepted, no
// override flag exists.

import { existsSync, mkdirSync, writeFileSync, chmodSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { ErpClient, applyEnvFile } from '../provision.mjs';
import { checkProdGuard, defaultEnvFile } from './index.mjs';

export const USER_EMAIL = 'tech01@aatilis.ir';
export const USER_FULL_NAME = 'همکار فنی ۰۱';
export const DEFAULT_PUBLIC_URL = 'http://erp-lab.aatilis.local:8086';

// CRM (frappe/crm v16, api/session.py CRM_ALLOWED_ROLES) reuses ERPNext's
// own "Sales Manager"/"Sales User" roles for its own access checks — it
// does not define a separate FCRM role — so nothing CRM-specific needs to
// be added beyond what the card already lists. "HR Manager" is included
// but skipped at creation time if the site has no such Role (HRMS not
// installed) — checked live rather than assumed either way.
export const ROLES = [
  'System Manager', 'Accounts Manager', 'Accounts User',
  'Sales Manager', 'Sales User', 'Sales Master Manager',
  'Purchase Manager', 'Purchase Master Manager',
  'Stock Manager', 'Manufacturing Manager', 'Projects Manager',
  'HR Manager',
];

export function outputPath() {
  return join(homedir(), 'داده', 'erpnext-sandbox-tech01.md');
}

export function generatePassword() {
  // >=20 chars, base64 alphabet only (no shell-hostile characters), never
  // logged — callers must not console.log/error this return value.
  return randomBytes(20).toString('base64').slice(0, 24);
}

// erp-lab is reachable from WG at this address too — bench routes HTTP by
// Host header, but erp-lab.aatilis.local:8086 answers `ping` with no Host
// header at all when hit by LAN IP (checked live: `curl -s -o /dev/null -w
// '%{http_code}' http://192.168.2.9:8086/api/method/ping` → 200), so the
// WG IP is expected to behave the same without needing a /etc/hosts entry.
export const DEFAULT_WG_URL = 'http://10.0.0.11:8086';

function writeCredentialsFile(path, { publicUrl, wgUrl, password }) {
  const dir = join(path, '..');
  if (!existsSync(dir)) mkdirSync(dir, { mode: 0o700, recursive: true });
  const content = `# دسترسی sandbox ERPNext برای tech01

آدرس سایت: ${publicUrl}
نام کاربری: ${USER_EMAIL}
رمز: ${password}

آدرس فقط از LAN دفتر/WG در دسترس است.
از WG (بی نیاز به ثبت در /etc/hosts): ${wgUrl}
`;
  writeFileSync(path, content, { mode: 0o600 });
  chmodSync(path, 0o600);
}

export async function run({ client, outputPath: path, publicUrl, wgUrl, rotate }) {
  const fileExists = existsSync(path);
  const { status } = await client.getDoc('User', USER_EMAIL);
  const userExists = status !== 404;

  if (userExists && fileExists && !rotate) {
    return { status: 'ok', path };
  }

  const availableRoles = [];
  for (const role of ROLES) {
    const r = await client.getDoc('Role', role);
    if (r.status !== 404) availableRoles.push(role);
  }

  const password = generatePassword();

  if (!userExists) {
    await client.createDoc('User', {
      email: USER_EMAIL,
      first_name: USER_FULL_NAME,
      user_type: 'System User',
      language: 'fa',
      send_welcome_email: 0,
      new_password: password,
      roles: availableRoles.map((role) => ({ role })),
    });
    writeCredentialsFile(path, { publicUrl, wgUrl, password });
    return { status: 'created', path };
  }

  // rotate: user exists, caller asked to rotate the password/file.
  await client.updateDoc('User', USER_EMAIL, { new_password: password });
  writeCredentialsFile(path, { publicUrl, wgUrl, password });
  return { status: 'rotated', path };
}

function parseArgs(argv) {
  const out = { site: undefined, host: undefined, publicUrl: DEFAULT_PUBLIC_URL, wgUrl: DEFAULT_WG_URL, rotate: false, envFile: undefined };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    switch (arg) {
      case '--site': out.site = argv[++i]; break;
      case '--host': out.host = argv[++i]; break;
      case '--public-url': out.publicUrl = argv[++i]; break;
      case '--wg-url': out.wgUrl = argv[++i]; break;
      case '--rotate': out.rotate = true; break;
      case '--env-file': out.envFile = argv[++i]; break;
      default: throw new Error(`آرگومان ناشناخته: ${arg}`);
    }
  }
  return out;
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
  applyEnvFile(args.envFile ?? defaultEnvFile());
  const site = args.site ?? process.env.ERP_LAB_URL;
  if (!site) {
    console.error('--site (یا env ERP_LAB_URL) لازم است.');
    process.exitCode = 1;
    return;
  }
  try {
    checkProdGuard(site, args.host);
    const client = new ErpClient({
      baseUrl: site,
      host: args.host,
      apiKey: process.env.ERP_LAB_API_KEY,
      apiSecret: process.env.ERP_LAB_API_SECRET,
    });
    const { status, path } = await run({ client, outputPath: outputPath(), publicUrl: args.publicUrl, wgUrl: args.wgUrl, rotate: args.rotate });
    console.log(path);
    console.log(status);
  } catch (err) {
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
