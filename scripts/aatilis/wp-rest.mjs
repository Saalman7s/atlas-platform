#!/usr/bin/env node
// wp-rest.mjs — REST client for an external WordPress/WooCommerce site that the panel
// cannot reach over SSH/aaPanel (only Application Passwords). Credentials are stored
// encrypted with the same `encv1:` AES-256-GCM format as @atlas/crypto AesGcmService,
// outside git:   ~/.config/atlas/secrets/wp-<site>.enc   (mode 600)
// key:           env WP_EXT_SECRET, else ~/.config/atlas/secrets/wp-ext.key (mode 600, created once)
//
// Usage:
//   wp-rest.mjs set-cred <site> <user>          # reads the application password from stdin
//   wp-rest.mjs <site> GET  <path> [--all]      # --all follows X-WP-TotalPages (per_page must be in path)
//   wp-rest.mjs <site> POST|PUT|DELETE <path> [json-file|-]
//   wp-rest.mjs <site> upload <file> [alt-text]  # POST raw bytes to /wp/v2/media, then sets alt_text if given
// <path> is relative to /wp-json, e.g. /wc/v3/products/categories?per_page=100
// Output: JSON on stdout; HTTP status on stderr.
import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync, chmodSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

const DIR = join(homedir(), '.config/atlas/secrets');
const PREFIX = 'encv1:';

function key() {
  let secret = process.env.WP_EXT_SECRET;
  if (!secret) {
    const f = join(DIR, 'wp-ext.key');
    if (!existsSync(f)) {
      mkdirSync(DIR, { recursive: true, mode: 0o700 });
      writeFileSync(f, randomBytes(32).toString('hex'), { mode: 0o600 });
    }
    secret = readFileSync(f, 'utf8').trim();
  }
  return createHash('sha256').update(secret).digest();
}

function encrypt(plain) {
  const iv = randomBytes(12);
  const c = createCipheriv('aes-256-gcm', key(), iv);
  const ct = Buffer.concat([c.update(plain, 'utf8'), c.final()]);
  return `${PREFIX}${iv.toString('hex')}:${c.getAuthTag().toString('hex')}:${ct.toString('hex')}`;
}

function decrypt(v) {
  const [iv, tag, ct] = v.slice(PREFIX.length).split(':').map((h) => Buffer.from(h, 'hex'));
  const d = createDecipheriv('aes-256-gcm', key(), iv);
  d.setAuthTag(tag);
  return Buffer.concat([d.update(ct), d.final()]).toString('utf8');
}

const credFile = (site) => join(DIR, `wp-${site}.enc`);

function loadCred(site) {
  const f = credFile(site);
  if (!existsSync(f)) throw new Error(`no credential for ${site}: run set-cred`);
  return JSON.parse(decrypt(readFileSync(f, 'utf8').trim()));
}

async function call(site, method, path, body) {
  const { url, user, pass } = loadCred(site);
  const res = await fetch(`${url}/wp-json${path}`, {
    method,
    headers: {
      Authorization: 'Basic ' + Buffer.from(`${user}:${pass.replace(/\s+/g, '')}`).toString('base64'),
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: body === undefined ? undefined : body,
    signal: AbortSignal.timeout(60_000),
  });
  const text = await res.text();
  let data;
  try { data = JSON.parse(text); } catch { data = text; }
  return { status: res.status, pages: Number(res.headers.get('x-wp-totalpages') || 1), data };
}

const MIME_BY_EXT = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif' };

async function uploadMedia(site, file) {
  const { url, user, pass } = loadCred(site);
  const base = file.split('/').pop();
  const ext = (base.split('.').pop() || '').toLowerCase();
  const mime = MIME_BY_EXT[ext] || 'application/octet-stream';
  const res = await fetch(`${url}/wp-json/wp/v2/media`, {
    method: 'POST',
    headers: {
      Authorization: 'Basic ' + Buffer.from(`${user}:${pass.replace(/\s+/g, '')}`).toString('base64'),
      'Content-Type': mime,
      'Content-Disposition': `attachment; filename="${base}"`,
      Accept: 'application/json',
    },
    body: readFileSync(file),
    signal: AbortSignal.timeout(120_000),
  });
  const text = await res.text();
  let data;
  try { data = JSON.parse(text); } catch { data = text; }
  return { status: res.status, data };
}

const [, , a1, a2, a3, a4] = process.argv;
if (a1 === 'set-cred') {
  const site = a2, user = a3;
  const pass = readFileSync(0, 'utf8').trim();
  if (!site || !user || !pass) throw new Error('usage: set-cred <site> <user>  (password on stdin)');
  mkdirSync(DIR, { recursive: true, mode: 0o700 });
  const url = site.startsWith('http') ? site : `https://${site}`;
  const name = url.replace(/^https?:\/\//, '').replace(/\/.*$/, '');
  writeFileSync(credFile(name), encrypt(JSON.stringify({ url, user, pass })), { mode: 0o600 });
  chmodSync(credFile(name), 0o600);
  console.error(`saved ${credFile(name)}`);
} else if (a2 === 'upload') {
  const site = a1, file = a3, altText = a4 || '';
  if (!site || !file) throw new Error('usage: wp-rest.mjs <site> upload <file> [alt-text]');
  const r = await uploadMedia(site, file);
  if (r.status >= 400) { console.error(r.status); console.log(JSON.stringify(r.data)); process.exit(1); }
  if (altText && r.data?.id) {
    const upd = await call(site, 'PUT', `/wp/v2/media/${r.data.id}`, JSON.stringify({ alt_text: altText }));
    if (upd.status < 400) r.data.alt_text = altText;
  }
  console.error(r.status);
  console.log(JSON.stringify(r.data));
} else {
  const site = a1, method = (a2 || 'GET').toUpperCase(), path = a3;
  if (!site || !path) throw new Error('usage: wp-rest.mjs <site> <METHOD> <path> [--all|json-file|-]');
  if (method === 'GET' && a4 === '--all') {
    let out = [], page = 1, pages = 1;
    do {
      const sep = path.includes('?') ? '&' : '?';
      const r = await call(site, 'GET', `${path}${sep}page=${page}`);
      if (r.status >= 400) { console.error(r.status); console.log(JSON.stringify(r.data)); process.exit(1); }
      out = out.concat(r.data); pages = r.pages; page++;
    } while (page <= pages);
    console.error(`200 (${out.length} items)`);
    console.log(JSON.stringify(out));
  } else {
    const body = a4 ? readFileSync(a4 === '-' ? 0 : a4, 'utf8') : undefined;
    const r = await call(site, method, path, body);
    console.error(r.status);
    console.log(typeof r.data === 'string' ? r.data : JSON.stringify(r.data));
    if (r.status >= 400) process.exit(1);
  }
}
