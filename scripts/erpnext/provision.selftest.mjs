#!/usr/bin/env node
// scripts/erpnext/provision.selftest.mjs
//
// In-memory fake ERPNext REST server (node:http) + two runs of provision's
// run() against it. First run must report 17 changes (8 custom fields,
// incl. atlas_app added by card 18, + 1 Custom DocPerm (card 16) + 5
// activity types + 3 webhooks), second run 0 changes. No network, no real
// ERPNext needed. Webhooks are located by their fixed `name` field
// (atlas-task-on-update / atlas-todo-after-insert / atlas-project-on-update)
// — not by filter — so computeName must honour body.name when present.

import http from 'node:http';
import { run } from './provision.mjs';

function startFakeErp() {
  // doctype -> Map(name -> doc)
  const store = new Map();
  let counter = 0;

  function docsOf(doctype) {
    if (!store.has(doctype)) store.set(doctype, new Map());
    return store.get(doctype);
  }

  function computeName(doctype, body) {
    if (doctype === 'Custom Field') return `${body.dt}-${body.fieldname}`;
    if (doctype === 'Activity Type') return body.activity_type;
    // Webhooks are provisioned with a fixed `name` so the second run finds
    // them by that name via GET; honour it here so idempotency works.
    if (body.name) return body.name;
    counter += 1;
    return `${doctype}-${counter}`;
  }

  function matchesFilters(doc, filters) {
    if (!filters) return true;
    return filters.every(([field, op, value]) => {
      if (op !== '=') return true;
      return doc[field] === value;
    });
  }

  // Seed roles so the "existence only" check passes.
  for (const role of ['Projects User', 'Projects Manager']) {
    docsOf('Role').set(role, { name: role });
  }

  const server = http.createServer((req, res) => {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
      try {
        handle(req, res, chunks.length ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : {});
      } catch (err) {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ exception: String(err) }));
      }
    });
  });

  function handle(req, res, body) {
    const url = new URL(req.url, 'http://fake-erp.local');
    const parts = url.pathname.split('/').filter(Boolean); // ['api','resource',doctype,name?]
    if (parts[0] !== 'api' || parts[1] !== 'resource') {
      res.writeHead(404);
      res.end();
      return;
    }
    const doctype = decodeURIComponent(parts[2]);
    const name = parts[3] ? decodeURIComponent(parts.slice(3).join('/')) : undefined;
    const docs = docsOf(doctype);

    if (req.method === 'GET' && name) {
      const doc = docs.get(name);
      if (!doc) {
        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ exception: 'DoesNotExistError' }));
        return;
      }
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ data: doc }));
      return;
    }

    if (req.method === 'GET' && !name) {
      const filters = url.searchParams.has('filters')
        ? JSON.parse(url.searchParams.get('filters'))
        : null;
      // Real ERPNext's `fields` param controls what a list GET returns; a
      // fake that always answers `{ name }` hides bugs in callers that read
      // other fields back (ensureDocPerm's read/select idempotency check
      // never saw real values here until this was added — it reported
      // `update` on every run, dry and real).
      const fields = url.searchParams.has('fields')
        ? JSON.parse(url.searchParams.get('fields'))
        : null;
      const list = [...docs.values()].filter((doc) => matchesFilters(doc, filters));
      const projected = fields
        ? list.map((doc) => Object.fromEntries(fields.map((f) => [f, doc[f]])))
        : list.map((doc) => ({ name: doc.name }));
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ data: projected }));
      return;
    }

    if (req.method === 'POST' && !name) {
      const docName = computeName(doctype, body);
      const doc = { name: docName, ...body };
      docs.set(docName, doc);
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ data: doc }));
      return;
    }

    if (req.method === 'PUT' && name) {
      const doc = docs.get(name);
      if (!doc) {
        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ exception: 'DoesNotExistError' }));
        return;
      }
      Object.assign(doc, body);
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ data: doc }));
      return;
    }

    res.writeHead(405);
    res.end();
  }

  return new Promise((resolvePromise) => {
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolvePromise({ server, baseUrl: `http://127.0.0.1:${port}` });
    });
  });
}

async function main() {
  const { server, baseUrl } = await startFakeErp();
  try {
    const opts = {
      site: baseUrl,
      dryRun: false,
      webhookUrl: 'http://example.local/api/erp/webhook',
      webhookSecret: 'selftest-secret',
      apiKey: 'fake-key',
      apiSecret: 'fake-secret',
    };

    const first = await run(opts);
    console.log('--- اجرای اول ---');
    console.log(first.lines.join('\n'));

    const second = await run(opts);
    console.log('--- اجرای دوم ---');
    console.log(second.lines.join('\n'));

    const ok = first.changes === 17 && second.changes === 0;
    console.log(ok ? '\nخودآزمون سبز: ۱۷ سپس ۰ changes.' : '\nخودآزمون قرمز!');
    process.exitCode = ok ? 0 : 1;
  } finally {
    server.close();
  }
}

main();
