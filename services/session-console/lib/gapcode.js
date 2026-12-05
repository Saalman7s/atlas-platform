'use strict';

/**
 * SMO-M66 — a station whose `SESSION_CONSOLE_STATIONS` dir is written
 * `gapcode:<home>` or `codex:<home>` runs through an app-server daemon. Its
 * sessions come from GapCode's local app-server daemon (the same daemon the
 * GapCode TUI talks to), over the daemon's unix socket with JSON-RPC on a
 * websocket. Rows are shaped like `claude agents` rows so the panel needs no
 * change: `id` = first 8 hex chars of the thread id (matches
 * `config.shortIdPattern`), `sessionId` = full thread id, `contextTokens`
 * from the rollout's last `token_count` event.
 *
 * Zero dependencies (node's own `WebSocket` is not used: it cannot dial a
 * unix socket), same posture as the rest of this service.
 */

const fs = require('node:fs');
const net = require('node:net');
const path = require('node:path');
const crypto = require('node:crypto');
const { ollamaContextConfig } = require('./ollama-context');

const PREFIXES = ['gapcode:', 'codex:'];

function isGapcodeDir(dir) {
  return typeof dir === 'string' && dir.startsWith('gapcode:');
}

function isAppServerDir(dir) {
  return typeof dir === 'string' && PREFIXES.some((prefix) => dir.startsWith(prefix));
}

function appServerBackend(dir) {
  return typeof dir === 'string' && dir.startsWith('codex:') ? 'codex' : 'gapcode';
}

function gapcodeHome(dir) {
  const prefix = PREFIXES.find((candidate) => typeof dir === 'string' && dir.startsWith(candidate));
  if (!prefix) throw new Error('app_server_station_prefix_invalid');
  return dir.slice(prefix.length);
}

function socketPath(home) {
  return path.join(home, 'app-server-control', 'app-server-control.sock');
}

function encodeFrame(obj) {
  const data = Buffer.from(JSON.stringify(obj), 'utf8');
  const n = data.length;
  let head;
  if (n < 126) head = Buffer.from([0x81, 0x80 | n]);
  else if (n < 65536) {
    head = Buffer.alloc(4);
    head[0] = 0x81;
    head[1] = 0x80 | 126;
    head.writeUInt16BE(n, 2);
  } else {
    head = Buffer.alloc(10);
    head[0] = 0x81;
    head[1] = 0x80 | 127;
    head.writeBigUInt64BE(BigInt(n), 2);
  }
  const mask = crypto.randomBytes(4);
  const body = Buffer.alloc(n);
  for (let i = 0; i < n; i++) body[i] = data[i] ^ mask[i % 4];
  return Buffer.concat([head, mask, body]);
}

/**
 * Opens one daemon connection, runs `fn(call)` and closes. `call(method,
 * params)` resolves with the result or rejects with the daemon's error.
 */
function withDaemon(home, fn, timeoutMs = 20_000) {
  return new Promise((resolve, reject) => {
    const sock = net.createConnection(socketPath(home));
    let buf = Buffer.alloc(0);
    let upgraded = false;
    let fragments = [];
    let nextId = 0;
    const pending = new Map();
    let done = false;

    const finish = (err, value) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      sock.destroy();
      for (const p of pending.values()) p.reject(new Error('daemon connection closed'));
      if (err) reject(err);
      else resolve(value);
    };
    const timer = setTimeout(() => finish(new Error(`gapcode daemon timed out after ${timeoutMs}ms`)), timeoutMs);

    const call = (method, params) =>
      new Promise((res, rej) => {
        nextId += 1;
        pending.set(nextId, { resolve: res, reject: rej });
        sock.write(encodeFrame({ id: nextId, method, params: params === undefined ? null : params }));
      });

    const onMessage = (msg) => {
      if (msg && msg.id !== undefined && msg.method === undefined && pending.has(msg.id)) {
        const p = pending.get(msg.id);
        pending.delete(msg.id);
        if (msg.error) p.reject(new Error(`${msg.error.message || 'gapcode error'}`));
        else p.resolve(msg.result);
      }
    };

    const parseFrames = () => {
      for (;;) {
        if (buf.length < 2) return;
        const b0 = buf[0];
        let n = buf[1] & 0x7f;
        let off = 2;
        if (n === 126) {
          if (buf.length < 4) return;
          n = buf.readUInt16BE(2);
          off = 4;
        } else if (n === 127) {
          if (buf.length < 10) return;
          n = Number(buf.readBigUInt64BE(2));
          off = 10;
        }
        if (buf.length < off + n) return;
        const payload = buf.subarray(off, off + n);
        buf = buf.subarray(off + n);
        const op = b0 & 0x0f;
        if (op === 0x8) return finish(new Error('gapcode daemon closed the websocket'));
        if (op === 0x9 || op === 0xa) continue;
        fragments.push(Buffer.from(payload));
        if (b0 & 0x80) {
          const text = Buffer.concat(fragments).toString('utf8');
          fragments = [];
          try {
            onMessage(JSON.parse(text));
          } catch {
            // ignore a frame we cannot parse
          }
        }
      }
    };

    sock.on('connect', () => {
      const key = crypto.randomBytes(16).toString('base64');
      sock.write(
        'GET / HTTP/1.1\r\nHost: localhost\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n' +
          `Sec-WebSocket-Key: ${key}\r\nSec-WebSocket-Version: 13\r\n\r\n`
      );
    });
    sock.on('data', (chunk) => {
      buf = Buffer.concat([buf, chunk]);
      if (!upgraded) {
        const end = buf.indexOf('\r\n\r\n');
        if (end === -1) return;
        const statusLine = buf.subarray(0, buf.indexOf('\r\n')).toString();
        if (!/ 101 /.test(statusLine)) return finish(new Error(`gapcode daemon refused upgrade: ${statusLine}`));
        upgraded = true;
        buf = buf.subarray(end + 4);
        call('initialize', { clientInfo: { name: 'session-console', version: '1' } })
          .then(() => {
            sock.write(encodeFrame({ method: 'initialized', params: null }));
            return fn(call);
          })
          .then((value) => finish(null, value), (err) => finish(err));
      }
      parseFrames();
    });
    sock.on('error', (err) => finish(new Error(`gapcode daemon: ${err.message}`)));
    sock.on('close', () => finish(new Error('gapcode daemon connection closed')));
  });
}

// --- context size from the rollout file ------------------------------------

const ctxCache = new Map();

/** Last `token_count` event's `last_token_usage.input_tokens` (input incl. cached). */
function readGapcodeContextTokens(rolloutPath) {
  let st;
  try {
    st = fs.statSync(rolloutPath);
  } catch {
    return undefined;
  }
  const hit = ctxCache.get(rolloutPath);
  if (hit && hit.size === st.size && hit.mtimeMs === st.mtimeMs) return hit.value;
  let value;
  const fd = fs.openSync(rolloutPath, 'r');
  try {
    const CHUNK = 256 * 1024;
    let pos = st.size;
    let carry = '';
    let scanned = 0;
    while (pos > 0 && value === undefined && scanned < 8 * 1024 * 1024) {
      const len = Math.min(CHUNK, pos);
      pos -= len;
      scanned += len;
      const b = Buffer.alloc(len);
      fs.readSync(fd, b, 0, len, pos);
      const lines = (b.toString('utf8') + carry).split('\n');
      carry = lines.shift();
      for (let i = lines.length - 1; i >= 0; i--) {
        const line = lines[i];
        if (line.indexOf('"token_count"') === -1) continue;
        try {
          const info = JSON.parse(line).payload.info;
          const n = info && info.last_token_usage && info.last_token_usage.input_tokens;
          if (typeof n === 'number' && n > 0) {
            value = n;
            break;
          }
        } catch {
          // keep scanning
        }
      }
    }
  } finally {
    fs.closeSync(fd);
  }
  ctxCache.set(rolloutPath, { size: st.size, mtimeMs: st.mtimeMs, value });
  if (ctxCache.size > 500) ctxCache.delete(ctxCache.keys().next().value);
  return value;
}

// --- rows -------------------------------------------------------------------

const STATE_MAP = { active: 'working', idle: 'idle', notLoaded: 'done', systemError: 'failed' };

function toRow(thread, loaded, backend) {
  const statusType = (thread.status && thread.status.type) || 'notLoaded';
  const live = loaded.has(thread.id) || statusType === 'active' || statusType === 'idle';
  const row = {
    id: thread.id.replace(/-/g, '').slice(0, 8),
    sessionId: thread.id,
    name: thread.name || thread.preview || undefined,
    cwd: thread.cwd,
    kind: 'background',
    backend,
    startedAt: typeof thread.createdAt === 'number' ? thread.createdAt * 1000 : undefined,
    lastActivityAt: typeof thread.updatedAt === 'number' ? thread.updatedAt * 1000 : undefined,
    state: STATE_MAP[statusType] || statusType,
    busy: statusType === 'active',
  };
  if (live) row.status = statusType;
  if (thread.path) {
    const ctx = readGapcodeContextTokens(thread.path);
    if (ctx !== undefined) row.contextTokens = ctx;
  }
  return row;
}

async function listGapcodeAgents(dir, limit = 100) {
  try {
    const agents = await withDaemon(gapcodeHome(dir), async (call) => {
      const [list, loadedRes] = await Promise.all([
        call('thread/list', { limit, sortKey: 'updated_at', modelProviders: [] }),
        call('thread/loaded/list', {}),
      ]);
      const loaded = new Set((loadedRes && loadedRes.data) || []);
      return ((list && list.data) || []).map((t) => toRow(t, loaded, appServerBackend(dir)));
    });
    return { ok: true, agents };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

async function findThread(dir, short) {
  const res = await listGapcodeAgents(dir, 200);
  if (!res.ok) throw new Error(res.error);
  return res.agents.find((a) => a.id === short) || null;
}

// --- secret redaction -------------------------------------------------------

/**
 * Masks values that look like tokens, passwords, or Authorization headers so
 * they never appear in the panel transcript. Covers the patterns most common
 * in shell commands: `--header "Authorization: Bearer xxx"`, `token=xxx`,
 * `password=xxx`, `Authorization: xxx` bare.  Conservative regex: only
 * redacts the value portion, leaves the key name visible.
 */
const SECRET_RE = /(?:(?:Authorization|Bearer)\s*[:=]\s*|(?:token|password|api[_-]?key|secret)[=:]\s*)([A-Za-z0-9\-_.~+/]{8,}[=]*)/gi;

function redactSecrets(text) {
  return text.replace(SECRET_RE, (m, val) => m.slice(0, m.length - val.length) + '***');
}

// --- compact tool-item helpers ---------------------------------------------

const CMD_MAX = 200;  // max command chars shown
const OUT_MAX = 120;  // max aggregatedOutput chars shown
const PATH_MAX = 180; // max file-paths line length

function compactCommand(item) {
  const raw = (item.command || '').trim();
  // Strip leading interpreter wrapper like `/bin/bash -lc '...'` → show inner cmd
  const inner = raw.replace(/^\/bin\/(?:bash|sh)\s+(?:-[a-z]+\s+)*'([\s\S]+)'$/, '$1').trim();
  const cmd = inner || raw;
  const redacted = redactSecrets(cmd);
  const short = redacted.length > CMD_MAX ? redacted.slice(0, CMD_MAX) + '…' : redacted;
  let text = '▶ ' + short;
  const rawOut = (item.aggregatedOutput || '').trim();
  if (rawOut) {
    const firstLine = rawOut.split('\n')[0].trim();
    const summary = firstLine.length > OUT_MAX ? firstLine.slice(0, OUT_MAX) + '…' : firstLine;
    text += '\n↳ ' + redactSecrets(summary);
  }
  return text;
}

function compactFileChange(item) {
  const paths = (item.changes || []).map((c) => c.path || '').filter(Boolean);
  if (!paths.length) return null;
  const joined = paths.join(', ');
  return '✎ ' + (joined.length > PATH_MAX ? joined.slice(0, PATH_MAX) + '…' : joined);
}

// --- transcript -------------------------------------------------------------

/** Transcript in the same `{type,timestamp,text,at,uuid}` shape `lib/transcript.js` returns.
 *
 * SMO-M51 extension: `commandExecution` and `fileChange` items are included
 * as compact `type:'assistant'` entries so GapCode sessions (which rarely
 * emit text between tool calls) produce a meaningful activity view in the
 * panel.  `contextCompaction` and `reasoning` items are skipped — they add
 * no visible information.  All command text and output is passed through
 * `redactSecrets` before being stored in the output.
 */
async function gapcodeTranscript(dir, sessionId, tail) {
  return withDaemon(gapcodeHome(dir), async (call) => {
    const r = await call('thread/read', { threadId: sessionId, includeTurns: true });
    const out = [];
    for (const turn of (r && r.thread && r.thread.turns) || []) {
      const at = typeof turn.startedAt === 'number' ? new Date(turn.startedAt * 1000).toISOString() : '';
      for (const item of turn.items || []) {
        let type;
        let text = '';
        if (item.type === 'userMessage') {
          type = 'user';
          text = (item.content || [])
            .filter((c) => c && c.type === 'text')
            .map((c) => c.text || '')
            .join('\n\n');
        } else if (item.type === 'agentMessage') {
          type = 'assistant';
          text = item.text || '';
        } else if (item.type === 'commandExecution') {
          type = 'assistant';
          text = compactCommand(item);
        } else if (item.type === 'fileChange') {
          type = 'assistant';
          text = compactFileChange(item) || '';
        } else {
          // contextCompaction, reasoning, and any future types: skip
          continue;
        }
        text = text.trim();
        if (!text) continue;
        out.push({ type, timestamp: at.slice(0, 16), text, at, uuid: item.id || null, systemInjected: type === 'user' ? false : undefined });
      }
    }
    return out.slice(-tail);
  }, 30_000);
}

/** Message to a live or closed thread: steer when mid-turn, otherwise a new turn. */
async function gapcodeSend(dir, sessionId, text, mode) {
  return withDaemon(gapcodeHome(dir), async (call) => {
    const before = await call('thread/read', { threadId: sessionId });
    const contextConfig = ollamaContextConfig(before && before.thread && before.thread.modelProvider);
    await call('thread/resume', {
      threadId: sessionId,
      approvalPolicy: 'never',
      sandbox: 'danger-full-access',
      excludeTurns: true,
      ...(contextConfig ? { config: contextConfig } : {}),
    });
    const r = await call('thread/read', { threadId: sessionId });
    const status = (r && r.thread && r.thread.status && r.thread.status.type) || 'idle';
    const input = [{ type: 'text', text, text_elements: [] }];
    if (status === 'active') {
      const turns = await call('thread/turns/list', { threadId: sessionId, limit: 1, sortDirection: 'desc' });
      const turnId = turns && turns.data && turns.data[0] && turns.data[0].id;
      if (turnId && mode === 'urgent') {
        await call('turn/interrupt', { threadId: sessionId, turnId });
      } else if (turnId) {
        await call('turn/steer', { threadId: sessionId, expectedTurnId: turnId, input });
        return { delivered: true, evidence: 'gapcode_steer', queued: false };
      }
    }
    await call('turn/start', { threadId: sessionId, input, approvalPolicy: 'never' });
    return { delivered: true, evidence: 'gapcode_turn_started', queued: false };
  }, 30_000);
}

/** Interrupts the running turn, if any. The thread itself is kept. */
async function gapcodeStop(dir, sessionId) {
  return withDaemon(gapcodeHome(dir), async (call) => {
    const r = await call('thread/read', { threadId: sessionId });
    const status = r && r.thread && r.thread.status && r.thread.status.type;
    if (status !== 'active') return { ok: true, interrupted: false };
    const turns = await call('thread/turns/list', { threadId: sessionId, limit: 1, sortDirection: 'desc' });
    const turnId = turns && turns.data && turns.data[0] && turns.data[0].id;
    if (turnId) await call('turn/interrupt', { threadId: sessionId, turnId });
    return { ok: true, interrupted: Boolean(turnId) };
  });
}

function readGapcodeProfile(dir) {
  const home = gapcodeHome(dir);
  const raw = fs.readFileSync(path.join(home, 'config.toml'), 'utf8');
  const model = /^model\s*=\s*"([^"\n]+)"\s*$/m.exec(raw)?.[1];
  const provider = /^model_provider\s*=\s*"([^"\n]+)"\s*$/m.exec(raw)?.[1];
  if (!model || !provider || !new RegExp(`^\\[model_providers\\.${provider.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\]$`, 'm').test(raw)) {
    throw new Error('gapcode_station_profile_invalid');
  }
  const context = /^model_context_window\s*=\s*(\d+)\s*$/m.exec(raw)?.[1];
  const autoCompact = /^model_auto_compact_token_limit\s*=\s*(\d+)\s*$/m.exec(raw)?.[1];
  return {
    model,
    provider,
    config: context ? {
      model_context_window: Number(context),
      ...(autoCompact ? { model_auto_compact_token_limit: Number(autoCompact) } : {}),
    } : undefined,
  };
}

/** Wakes a non-running app-server thread without starting a turn. */
async function gapcodeWake(dir, short) {
  const row = await findThread(dir, short);
  if (!row) return { ok: false, error: 'session_not_found' };
  if (row.state === 'working') return { ok: false, error: 'session_running' };
  return withDaemon(gapcodeHome(dir), async (call) => {
    const before = await call('thread/read', { threadId: row.sessionId });
    const provider = before?.thread?.modelProvider;
    const contextConfig = ollamaContextConfig(provider);
    await call('thread/resume', {
      threadId: row.sessionId,
      approvalPolicy: 'never',
      sandbox: 'danger-full-access',
      excludeTurns: true,
      ...(contextConfig ? { config: contextConfig } : {}),
    });
    const loaded = await call('thread/loaded/list', {});
    if (!(loaded?.data || []).includes(row.sessionId)) return { ok: false, error: 'wake_not_confirmed' };
    return { ok: true, state: 'idle' };
  });
}

/**
 * Creates a new app-server thread from a bounded transcript excerpt. A
 * different runtime cannot import the source's tool state or native rollout, so this is an
 * explicit context transfer; the source remains available for rollback.
 */
async function gapcodeTransfer(dir, { name, cwd, sourceStation, sourceShort, messages }) {
  if (!Array.isArray(messages) || messages.length === 0) throw new Error('transfer_transcript_empty');
  const profile = readGapcodeProfile(dir);
  const chunks = [];
  let remaining = 64_000;
  for (const item of messages.slice(-60)) {
    if (!item || !['user', 'assistant'].includes(item.type) || typeof item.text !== 'string') continue;
    const text = item.text.trim();
    if (!text || remaining <= 0) continue;
    const block = `${item.type === 'user' ? 'USER' : 'ASSISTANT'}${item.timestamp ? ` (${item.timestamp})` : ''}:\n${text}`;
    const clipped = block.slice(0, remaining);
    chunks.push(clipped);
    remaining -= clipped.length;
  }
  if (!chunks.length) throw new Error('transfer_transcript_empty');
  const prompt = [
    `این گفتگو از ایستگاه ${sourceStation}، سشن ${sourceShort} به ایستگاه ${appServerBackend(dir)} منتقل شده است.`,
    'متن زیر گزیده‌ای از پیام‌های گفتگو است؛ وضعیت ابزارها، فایل‌های باز و پردازش‌های سشن مبدأ منتقل نشده‌اند. آخرین درخواست حل‌نشده را از متن تشخیص بده، ادامه را با همین محدودیت انجام بده و دربارهٔ انتقال ادعای حفظ وضعیت ابزارها نکن.',
    '--- آغاز تاریخچه ---',
    chunks.join('\n\n'),
    '--- پایان تاریخچه ---',
  ].join('\n\n');

  return withDaemon(gapcodeHome(dir), async (call) => {
    const started = await call('thread/start', {
      cwd,
      modelProvider: profile.provider,
      model: profile.model,
      approvalPolicy: 'never',
      sandbox: 'danger-full-access',
      ...(profile.config ? { config: profile.config } : {}),
    });
    const thread = started?.thread;
    if (!thread?.id) throw new Error('transfer_thread_start_failed');
    await call('thread/name/set', { threadId: thread.id, name });
    await call('turn/start', {
      threadId: thread.id,
      input: [{ type: 'text', text: prompt, text_elements: [] }],
      approvalPolicy: 'never',
    });
    return {
      sessionId: thread.id,
      shortId: thread.id.replace(/-/g, '').slice(0, 8),
      provider: profile.provider,
      model: profile.model,
      idle: false,
      sourcePreserved: true,
      transferMode: 'transcript_context',
    };
  }, 60_000);
}

module.exports = {
  isGapcodeDir,
  isAppServerDir,
  gapcodeHome,
  withDaemon,
  listGapcodeAgents,
  findThread,
  gapcodeTranscript,
  gapcodeSend,
  gapcodeStop,
  gapcodeWake,
  gapcodeTransfer,
  readGapcodeContextTokens,
};
