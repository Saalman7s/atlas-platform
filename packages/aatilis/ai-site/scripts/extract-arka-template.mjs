#!/usr/bin/env node
/**
 * One-time dev tool: reads the original wp-builder arka-pages / woodmart-base-config
 * fixtures and mechanically produces (a) templated JSON (placeholders in place of
 * business-specific values) and (b) the generated spec data those placeholders
 * resolve against. Never hand-retypes Persian text — every extracted string is a
 * verbatim substring of the source file, copied by the script, so the golden test
 * (applyTemplate(template, arkaSpec) === original) is correct by construction.
 *
 * Not shipped as part of the package's runtime; kept for reproducibility.
 * Run with: node scripts/extract-arka-template.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const FIXDIR = path.join(ROOT, 'src/templates/arka-corporate/__fixtures__/original');
const OUTDIR = path.join(ROOT, 'src/templates/arka-corporate');
const SPECDIR = path.join(ROOT, 'src/spec/generated');

fs.mkdirSync(path.join(OUTDIR, 'pages'), { recursive: true });
fs.mkdirSync(path.join(OUTDIR, 'site'), { recursive: true });
fs.mkdirSync(SPECDIR, { recursive: true });

const PAGE_KEYS = [
  'home', 'about', 'contact', 'services', 'careers',
  'accounting-services', 'tax-services', 'financial-consulting',
  'business-financial-solutions', 'arka-academy',
];

// ---------------------------------------------------------------------------
// Known, ASCII-safe identity values (colors/phones/urls) — safe to hardcode
// here since none of this is Persian text that risks a retyping mismatch.
// ---------------------------------------------------------------------------
const BRAND_COLORS = {
  '#16233A': 'brand.colors.primaryNavy',
  '#C9A87C': 'brand.colors.matteGold',
  '#3A3A3A': 'brand.colors.text',
};

const PHONES = ['09935292734', '09055287403']; // order per site.config.json
const TEL_HREFS = PHONES.map((p) => `tel:+98${p.slice(1)}`);

const SOCIAL = {
  instagram: { handle: 'FinancialArca', hosts: ['instagram.com'] },
  telegram: { handle: 'FinancialArca', hosts: ['t.me'] },
  rubika: { handle: 'FinancialArca', hosts: ['rubika.ir'] },
};

const BASE_URL = 'http://localhost:8008';

// slug (percent-decoded, exact bytes as they appear url-encoded in source) -> page key
const SLUG_TO_KEY = {
  '': 'home',
  'درباره-ما-گروه-مالی-آرکا': 'about',
  'خدمات-مالی-و-مالیاتی': 'services',
  'استخدام-حسابدار-و-کارشناس-مالی': 'careers',
  'تماس-با-گروه-مالی-آرکا': 'contact',
  'خدمات-حسابداری-آرکا': 'accounting-services',
  'خدمات-مالیاتی-آرکا': 'tax-services',
  'مشاوره-مالی-و-مدیریتی-آرکا': 'financial-consulting',
  'راهکارهای-مالی-کسب-و-کار-آرکا': 'business-financial-solutions',
  'آکادمی-آرکا': 'arka-academy',
  'blog': 'blog',
};

function urlToPageKey(url) {
  let rest;
  if (url.startsWith(BASE_URL)) {
    rest = url.slice(BASE_URL.length);
  } else if (url.startsWith('/')) {
    rest = url;
  } else {
    return null;
  }
  if (rest.startsWith('/')) rest = rest.slice(1);
  if (rest.endsWith('/')) rest = rest.slice(0, -1);
  let decoded;
  try {
    decoded = decodeURIComponent(rest);
  } catch {
    return null;
  }
  return Object.prototype.hasOwnProperty.call(SLUG_TO_KEY, decoded) ? SLUG_TO_KEY[decoded] : null;
}

const TEXT_KEYS = new Set([
  'title', 'subtitle', 'after_title', 'content', 'text', 'editor',
  'btn_text', 'icon_text', 'label', 'value', 'name', 'position',
  'item_title', 'item_content', 'list_content', 'copyrights',
]);

// ---------------------------------------------------------------------------
// Extraction state
// ---------------------------------------------------------------------------
const contentBag = {}; // { fileKey: { f0: "...", f1: "..." } }
const mediaMap = {}; // { key: {id, url} }
const mediaIdToKey = new Map(); // id(String) -> key
const bindings = {}; // { fileKey: [{oldId, key}] }
const unhandledLinks = [];
// pageKey -> the exact original absolute URL byte-for-byte (percent-encoding
// case included), captured the first time it's seen, never hand-retyped.
const pageUrls = {};
let counters = { text: 0, media: 0, link: 0, color: 0 };

function sanitizeKey(basename) {
  const noExt = basename.replace(/\.[a-zA-Z0-9]+$/, '');
  return noExt
    .split(/[-_ ]+/)
    .map((part, i) => (i === 0 ? part.toLowerCase() : part.charAt(0).toUpperCase() + part.slice(1).toLowerCase()))
    .join('')
    .replace(/[^a-zA-Z0-9]/g, '');
}

// Files whose top level is a true Elementor node tree (`_elementor_data` shape):
// media in these is restored at apply-time via @aatilis/wp-cli's replaceMediaInTree,
// so the template keeps the literal original {id,url,...} and we only record a
// binding. header.json / theme-settings.json are NOT Elementor trees (WoodMart's
// own header-builder / flat option-dump shapes) — replaceMediaInTree can't walk
// them (it expects ElementorNode[].settings/.elements), so their media goes
// through the same generic placeholder mechanism as everything else there.
const ELEMENTOR_SHAPED_FILES = new Set([
  ...PAGE_KEYS.map((k) => `page__${k}`),
  'site__footer',
  'site__popup',
]);

function registerMedia(node, fileKey) {
  // id is only a reliable dedup key when non-empty; several distinct real
  // images in this dataset legitimately have id:"" (no WP attachment, direct
  // URL only) and must not collapse into one media entry.
  const idStr = String(node.id);
  const dedupKey = node.id !== '' && node.id != null ? `id:${idStr}` : `url:${node.url}`;
  let key = mediaIdToKey.get(dedupKey);
  if (!key) {
    const basename = String(node.url).split('/').pop() || `media${mediaIdToKey.size}`;
    let candidate = sanitizeKey(basename) || `media${mediaIdToKey.size}`;
    let n = 1;
    while (Object.prototype.hasOwnProperty.call(mediaMap, candidate)) {
      candidate = `${sanitizeKey(basename)}${++n}`;
    }
    key = candidate;
    mediaIdToKey.set(dedupKey, key);
    mediaMap[key] = { id: node.id, url: node.url };
    counters.media++;
  }
  // replaceMediaInTree matches every node whose id equals oldAttachmentId —
  // safe only when id is a real, non-empty attachment id. Several widgets in
  // this dataset store id:"" (no WP attachment, direct URL only), and a
  // single file can contain *multiple distinct* such images; since they'd
  // all share the same (empty) id, a binding keyed by id can't tell them
  // apart and would wrongly overwrite one with another. Those go through
  // the ordinary placeholder mechanism instead, regardless of file shape.
  const hasRealId = node.id !== '' && node.id != null;
  if (hasRealId && ELEMENTOR_SHAPED_FILES.has(fileKey)) {
    bindings[fileKey] = bindings[fileKey] || [];
    if (!bindings[fileKey].some((b) => String(b.oldId) === idStr)) {
      bindings[fileKey].push({ oldId: node.id, key });
    }
    return { mode: 'literal', node };
  }
  return { mode: 'placeholder', node: { ...node, id: `{{media.${key}.id}}`, url: `{{media.${key}.url}}` } };
}

function registerText(fileKey, value) {
  contentBag[fileKey] = contentBag[fileKey] || {};
  const idx = Object.keys(contentBag[fileKey]).length;
  const fieldKey = `f${idx}`;
  contentBag[fileKey][fieldKey] = value;
  counters.text++;
  return `content.${fileKey}.${fieldKey}`;
}

function classifyLink(url, fileKey, ctxPath) {
  if (url === '' || url === '#') return null;
  const telIdx = TEL_HREFS.indexOf(url);
  if (telIdx !== -1) {
    counters.link++;
    return `contact.phones.${telIdx}|tel`;
  }
  for (const [network, cfg] of Object.entries(SOCIAL)) {
    if (cfg.hosts.some((h) => url.includes(`://${h}/`) || url.includes(`://www.${h}/`))) {
      counters.link++;
      return `social.${network}.url`;
    }
  }
  const pageKey = urlToPageKey(url);
  if (pageKey) {
    counters.link++;
    const isRelative = !url.startsWith(BASE_URL);
    if (!isRelative && !pageUrls[pageKey]) {
      pageUrls[pageKey] = url; // capture the exact original bytes, once
    }
    return `pages.${pageKey}.url${isRelative ? '|path' : ''}`;
  }
  unhandledLinks.push({ fileKey, ctxPath, url });
  return null;
}

function isPlainObject(v) {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

/**
 * Single generic walker, shape-agnostic. Handles:
 *  - Elementor node trees (arka-pages/*.json, footer, popup)
 *  - the flat woodmart theme-settings option dump
 *  - the WoodMart header-builder's {id,value,type} param-wrapper shape
 * Never adds/removes/reorders keys — only ever swaps a leaf value or a whole
 * media node for a placeholder, so key order (and therefore encodeElementorData
 * byte output) is preserved automatically.
 */
function walk(node, parentKey, fileKey, ctxPath) {
  if (Array.isArray(node)) {
    return node.map((item, i) => walk(item, parentKey, fileKey, `${ctxPath}[${i}]`));
  }
  if (isPlainObject(node)) {
    const keys = Object.keys(node);
    // media ref: has both id and url, and url is an actual reference (not a
    // structural "background" config left empty because no image is set)
    if (keys.includes('id') && keys.includes('url') && typeof node.url === 'string' && node.url !== '') {
      const { mode, node: resolved } = registerMedia(node, fileKey);
      return mode === 'literal' ? node : resolved;
    }
    // link-ish: has url (string), no id
    if (keys.includes('url') && typeof node.url === 'string' && !keys.includes('id')) {
      const expr = classifyLink(node.url, fileKey, `${ctxPath}.url`);
      if (expr) {
        return { ...node, url: `{{${expr}}}` };
      }
      return node;
    }
    // WoodMart header param wrapper: exactly {id, value, type} with id = param name
    if (keys.length === 3 && keys.includes('id') && keys.includes('value') && keys.includes('type') && typeof node.id === 'string') {
      if (typeof node.value === 'string' && node.value !== '' && TEXT_KEYS.has(node.id)) {
        const expr = registerText(fileKey, node.value);
        return { ...node, value: `{{${expr}}}` };
      }
      return { ...node, value: walk(node.value, node.id, fileKey, `${ctxPath}.value`) };
    }
    const out = {};
    for (const k of keys) {
      out[k] = walk(node[k], k, fileKey, `${ctxPath}.${k}`);
    }
    return out;
  }
  if (typeof node === 'string') {
    if (Object.prototype.hasOwnProperty.call(BRAND_COLORS, node)) {
      counters.color++;
      return `{{${BRAND_COLORS[node]}}}`;
    }
    if (TEXT_KEYS.has(parentKey) && node !== '') {
      const expr = registerText(fileKey, node);
      return `{{${expr}}}`;
    }
    return node;
  }
  return node;
}

function loadJson(p) {
  return JSON.parse(fs.readFileSync(p, 'utf8'));
}

function writeJson(p, data) {
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, JSON.stringify(data, null, 2) + '\n', 'utf8');
}

// ---------------------------------------------------------------------------
// 1) Pages (ElementorNode[])
// ---------------------------------------------------------------------------
for (const key of PAGE_KEYS) {
  const src = loadJson(path.join(FIXDIR, 'pages', `${key}.json`));
  const fileKey = `page__${key}`;
  const templated = walk(src, null, fileKey, 'root');
  writeJson(path.join(OUTDIR, 'pages', `${key}.json`), templated);
}

// ---------------------------------------------------------------------------
// 2) footer.json / popup.json (ElementorNode[], cms_block)
// ---------------------------------------------------------------------------
for (const key of ['footer', 'popup']) {
  const src = loadJson(path.join(FIXDIR, 'site', `${key}.json`));
  const fileKey = `site__${key}`;
  const templated = walk(src, null, fileKey, 'root');
  writeJson(path.join(OUTDIR, 'site', `${key}.json`), templated);
}

// ---------------------------------------------------------------------------
// 3) theme-settings.json (flat WoodMart option dump — same generic walker)
// ---------------------------------------------------------------------------
{
  const src = loadJson(path.join(FIXDIR, 'site', 'theme-settings.json'));
  const fileKey = 'site__theme-settings';
  const templated = walk(src, null, fileKey, 'root');
  writeJson(path.join(OUTDIR, 'site', 'theme-settings.json'), templated);
}

// ---------------------------------------------------------------------------
// 4) header.json (WoodMart header-builder tree — same generic walker handles
//    the {id,value,type} param-wrapper shape natively)
// ---------------------------------------------------------------------------
{
  const src = loadJson(path.join(FIXDIR, 'site', 'header.json'));
  const fileKey = 'site__header';
  const templated = walk(src, null, fileKey, 'root');
  writeJson(path.join(OUTDIR, 'site', 'header.json'), templated);
}

// ---------------------------------------------------------------------------
// Write generated spec data
// ---------------------------------------------------------------------------
// Fill any page never linked to in absolute form anywhere in the 14 files
// (home, about) with a reconstructed URL — safe because such a page is only
// ever referenced via the `|path` filter (which decodes+strips, independent
// of encodeURIComponent's hex-case), never as an absolute placeholder.
for (const [slug, key] of Object.entries(SLUG_TO_KEY)) {
  if (!pageUrls[key]) {
    pageUrls[key] = `${BASE_URL}/${slug ? encodeURIComponent(slug) + '/' : ''}`;
  }
}

writeJson(path.join(SPECDIR, 'arka-content.json'), contentBag);
writeJson(path.join(SPECDIR, 'arka-media.json'), mediaMap);
writeJson(path.join(SPECDIR, 'arka-media-bindings.json'), bindings);
writeJson(path.join(SPECDIR, 'arka-page-urls.json'), pageUrls);

console.log('--- extraction summary ---');
console.log('text params  :', counters.text);
console.log('media items  :', counters.media);
console.log('link params  :', counters.link);
console.log('color params :', counters.color);
console.log('unhandled links:', unhandledLinks.length);
for (const u of unhandledLinks) console.log('  ', u.fileKey, u.ctxPath, u.url);
