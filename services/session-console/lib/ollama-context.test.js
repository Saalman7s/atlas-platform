'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const vm = require('node:vm');
const { createRequire } = require('node:module');
const { test } = require('node:test');
const { ollamaContextConfig } = require('./ollama-context');

test('registered context and compact threshold; cloud and legacy remain unchanged', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ollama-context-'));
  const file = path.join(dir, 'stations.json');
  try {
    fs.writeFileSync(file, JSON.stringify({ stations: [{ id: 'gpu1', context: 65536 }, { id: 'office' }] }));
    assert.deepEqual(ollamaContextConfig('ollama-gpu1', file), { model_context_window: 65536, model_auto_compact_token_limit: 55705 });
    assert.equal(ollamaContextConfig('ollama-office', file), null);
    assert.equal(ollamaContextConfig('cloud', '/missing'), null);
    fs.writeFileSync(file, JSON.stringify({ stations: [{ id: 'gpu1', context: '65536' }] }));
    assert.throws(() => ollamaContextConfig('ollama-gpu1', file), /integer context/);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('panel send supplies registered config on resume, without real daemon', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ollama-panel-'));
  const file = path.join(dir, 'stations.json');
  const old = process.env.OLLAMA_GW_STATIONS;
  fs.writeFileSync(file, JSON.stringify({ stations: [{ id: 'gpu1', context: 98304 }] }));
  process.env.OLLAMA_GW_STATIONS = file;
  try {
    for (const provider of ['ollama-gpu1', 'cloud']) {
      const calls = [];
      const fixtureCall = async (method, params) => {
        calls.push([method, params]);
        return method === 'thread/read' ? { thread: { modelProvider: provider, status: { type: 'idle' } } } : {};
      };
      const filename = path.join(__dirname, 'gapcode.js');
      const sandbox = { require: createRequire(filename), module: { exports: {} }, fixtureCall };
      vm.runInNewContext(fs.readFileSync(filename, 'utf8') + '\nwithDaemon = async (_home, fn) => fn(fixtureCall);', sandbox);
      await sandbox.module.exports.gapcodeSend('gapcode:/fixture', 'fixture-id', 'synthetic', 'normal');
      const resume = calls.find(([method]) => method === 'thread/resume')[1];
      if (provider === 'ollama-gpu1') assert.equal(resume.config.model_context_window, 98304);
      else assert.equal(Object.hasOwn(resume, 'config'), false);
    }
  } finally {
    if (old === undefined) delete process.env.OLLAMA_GW_STATIONS;
    else process.env.OLLAMA_GW_STATIONS = old;
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
