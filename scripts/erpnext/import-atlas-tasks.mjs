#!/usr/bin/env node
// scripts/erpnext/import-atlas-tasks.mjs
//
// Idempotent importer: docs/core/ops/tasks/atlas-tasks.json (221 items, 13
// apps; extracted by extract-atlas-tasks.mjs, SMO-M60 card 18) -> one
// ERPNext Project per Atlas app + one Task per open item (SMO-M60 card 18b).
//
// ESM, zero new deps, Node >= 22 global fetch. Reuses ErpClient, env-file
// loading and the production guard from provision.mjs, and the apps.tsv
// loader from extract-atlas-tasks.mjs — no copy-paste.
//
// Usage:
//   node scripts/erpnext/import-atlas-tasks.mjs --site <baseUrl> [--host <h>] \
//     --workspace-id <id> --file <json> [--dry-run] [--i-know-this-is-prod] \
//     [--env-file <path>]
//
// Idempotent by construction:
//   - Project matched by Custom Field `atlas_app`, never by name — Project's
//     `name` is an autoseries (PROJ-####) independent of `project_name`, so
//     matching on the human title would silently create duplicates the
//     moment anyone edited it in the ERPNext UI.
//   - Task matched by (project, subject) exact string match.
//   - Neither is ever updated once created — this script only fills gaps.
//
// See scripts/erpnext/README.md for env vars and the prod guard.

import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { ErpClient, ErpUnavailableError, isProdTarget, applyEnvFile } from './provision.mjs';
import { loadApps } from './extract-atlas-tasks.mjs';
import { PROD_HOST_MARKER } from './desired.mjs';

function parseArgs(argv) {
  const out = {
    site: undefined,
    host: undefined,
    workspaceId: undefined,
    file: undefined,
    dryRun: false,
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
      case '--workspace-id':
        out.workspaceId = argv[++i];
        break;
      case '--file':
        out.file = argv[++i];
        break;
      case '--dry-run':
        out.dryRun = true;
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

// ---- markdown -> simple HTML -----------------------------------------------
//
// Task.description is a Frappe "Text Editor" field: it stores/renders HTML,
// not markdown. The source items (atlas-tasks.json) are mechanically
// extracted plain text with occasional `- ` bullets; this converts
// paragraphs, bullet/ordered lists, inline `code`, and [text](url) links,
// escaping everything else so no stray HTML from a roadmap line can inject
// markup into the ERPNext UI.

function escapeHtml(s) {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function inlineMd(escapedLine) {
  // Code spans before links: a `[like this]` inside a code span must not be
  // read as link syntax.
  let out = escapedLine.replace(/`([^`]+)`/g, (_m, code) => `<code>${code}</code>`);
  out = out.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_m, text, url) => `<a href="${url}">${text}</a>`);
  return out;
}

// Line-by-line state machine within one blank-line-delimited block, so a
// block that mixes a prose lead-in with a bullet list (common in the real
// ROADMAP/HANDOFF text this was extracted from) renders as <p> then <ul>,
// not one flattened paragraph.
function renderLines(lines) {
  const out = [];
  let paraBuf = [];
  let listBuf = [];
  let listTag = null; // 'ul' | 'ol'

  const flushPara = () => {
    if (paraBuf.length) {
      out.push(`<p>${paraBuf.join('<br>')}</p>`);
      paraBuf = [];
    }
  };
  const flushList = () => {
    if (listBuf.length) {
      out.push(`<${listTag}>${listBuf.map((i) => `<li>${i}</li>`).join('')}</${listTag}>`);
      listBuf = [];
      listTag = null;
    }
  };

  for (const raw of lines) {
    const bullet = raw.match(/^[-*]\s+(.*)$/);
    const ordered = raw.match(/^\d+[.)]\s+(.*)$/);
    if (bullet) {
      flushPara();
      if (listTag && listTag !== 'ul') flushList();
      listTag = 'ul';
      listBuf.push(inlineMd(escapeHtml(bullet[1])));
    } else if (ordered) {
      flushPara();
      if (listTag && listTag !== 'ol') flushList();
      listTag = 'ol';
      listBuf.push(inlineMd(escapeHtml(ordered[1])));
    } else {
      flushList();
      paraBuf.push(inlineMd(escapeHtml(raw)));
    }
  }
  flushPara();
  flushList();
  return out;
}

export function markdownToHtml(text) {
  if (!text) return '';
  const blocks = text.replace(/\r\n/g, '\n').split(/\n{2,}/);
  const parts = [];
  for (const block of blocks) {
    const lines = block
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l.length > 0);
    if (!lines.length) continue;
    parts.push(...renderLines(lines));
  }
  return parts.join('\n');
}

// ---- import -----------------------------------------------------------

async function ensureProject(client, { code, label, workspaceId, company, dryRun }) {
  const { data: list } = await client.getList('Project', {
    filters: [['atlas_app', '=', code]],
    fields: ['name', 'atlas_app'],
    limit: 1,
  });
  const existing = Array.isArray(list) ? list[0] : null;
  if (existing) return { name: existing.name, created: false };

  const projectName = `پلتفرم اطلس — ${label}`;
  if (dryRun) return { name: `(dry-run) ${projectName}`, created: true };

  const { data: created } = await client.createDoc('Project', {
    naming_series: 'PROJ-.####',
    project_name: projectName,
    atlas_app: code,
    atlas_workspace_id: workspaceId,
    status: 'Open',
    company,
  });
  return { name: created.name, created: true };
}

async function ensureTask(client, { projectName, item, dryRun }) {
  const { data: list } = await client.getList('Task', {
    filters: [
      ['project', '=', projectName],
      ['subject', '=', item.subject],
    ],
    fields: ['name'],
    limit: 1,
  });
  const existing = Array.isArray(list) ? list[0] : null;
  if (existing) return { created: false };
  if (dryRun) return { created: true };

  const fields = {
    project: projectName,
    subject: item.subject,
    status: item.status === 'Working' ? 'Working' : 'Open',
    description: markdownToHtml(item.description),
    atlas_unit: 'TECH',
  };
  if (item.session_code) fields.atlas_session_code = item.session_code;
  await client.createDoc('Task', fields);
  return { created: true };
}

export async function run({ site, host, workspaceId, items, dryRun, apiKey, apiSecret, iKnowThisIsProd }) {
  if (isProdTarget(site, host) && !iKnowThisIsProd) {
    throw Object.assign(
      new Error(
        `هدف روی ${PROD_HOST_MARKER} (production) است؛ بی --i-know-this-is-prod اجرا نمی‌شود.`,
      ),
      { code: 'PROD_GUARD' },
    );
  }
  const client = new ErpClient({ baseUrl: site, host, apiKey, apiSecret });

  const { data: globalDefaults } = await client.getDoc('Global Defaults', 'Global Defaults');
  const company = globalDefaults?.default_company;
  if (!company) {
    throw new Error(
      'Global Defaults.default_company خالی است؛ یک شرکت پیش‌فرض در ERPNext لازم است.',
    );
  }

  const appsBySlug = new Map(loadApps().map((a) => [a.slug, a]));

  const byApp = new Map();
  for (const item of items) {
    if (!byApp.has(item.app)) byApp.set(item.app, []);
    byApp.get(item.app).push(item);
  }

  const perApp = [];
  let totalCreated = 0;
  let totalExisting = 0;

  for (const [slug, appItems] of byApp) {
    const meta = appsBySlug.get(slug);
    if (!meta) {
      perApp.push({ slug, error: `اپ "${slug}" در apps.tsv نیست — رد شد` });
      continue;
    }

    const project = await ensureProject(client, {
      code: meta.code,
      label: meta.label,
      workspaceId,
      company,
      dryRun,
    });

    let created = 0;
    let existing = 0;
    for (const item of appItems) {
      const result = await ensureTask(client, { projectName: project.name, item, dryRun });
      if (result.created) created += 1;
      else existing += 1;
    }
    totalCreated += created;
    totalExisting += existing;
    perApp.push({
      slug,
      code: meta.code,
      project: project.name,
      projectCreated: project.created,
      created,
      existing,
    });
  }

  return { perApp, totalCreated, totalExisting };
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
  if (!args.workspaceId) {
    console.error('--workspace-id لازم است.');
    process.exitCode = 1;
    return;
  }
  if (!args.file) {
    console.error('--file لازم است.');
    process.exitCode = 1;
    return;
  }

  if (isProdTarget(site, host) && !args.iKnowThisIsProd) {
    console.error(
      `هدف روی ${PROD_HOST_MARKER} (production) است؛ بی --i-know-this-is-prod اجرا نمی‌شود.`,
    );
    process.exitCode = 2;
    return;
  }

  let items;
  try {
    items = JSON.parse(readFileSync(args.file, 'utf8'));
  } catch (err) {
    console.error(`خواندن ${args.file} شکست خورد: ${err.message}`);
    process.exitCode = 1;
    return;
  }
  if (!Array.isArray(items)) {
    console.error(`${args.file} باید آرایه‌ی JSON باشد.`);
    process.exitCode = 1;
    return;
  }

  try {
    const { perApp, totalCreated, totalExisting } = await run({
      site,
      host,
      workspaceId: args.workspaceId,
      items,
      dryRun: args.dryRun,
      apiKey: process.env.ERPNEXT_PROVISIONER_KEY,
      apiSecret: process.env.ERPNEXT_PROVISIONER_SECRET,
      iKnowThisIsProd: args.iKnowThisIsProd,
    });
    for (const row of perApp) {
      if (row.error) {
        console.log(`${row.slug}: ${row.error}`);
        continue;
      }
      const tag = row.projectCreated ? ' — پروژه تازه' : '';
      console.log(`${row.slug} (${row.code}, ${row.project}${tag}): created ${row.created}, existing ${row.existing}`);
    }
    console.log(`\nجمع: ${totalCreated} Task تازه، ${totalExisting} از قبل بودند، ${perApp.length} اپ.`);
    if (args.dryRun) console.log('(dry-run — چیزی نوشته نشد)');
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
