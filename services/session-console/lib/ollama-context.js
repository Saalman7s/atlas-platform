'use strict';

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

function ollamaContextConfig(provider, registryPath) {
  const ninferContexts = { 'ninfer-egpu1': 131072, 'ninfer-claude-egpu1': 131072 };
  if (typeof provider === 'string' && Object.hasOwn(ninferContexts, provider)) {
    const context = ninferContexts[provider];
    return { model_context_window: context, model_auto_compact_token_limit: Math.floor(context * 90 / 100) };
  }
  if (typeof provider !== 'string' || !provider.startsWith('ollama-')) return null;
  let registry = registryPath || process.env.OLLAMA_GW_STATIONS
    || path.resolve(__dirname, '../../../../aatilis_ops/tools/ollama-stations/stations.json');
  if (registry.startsWith('~/')) registry = path.join(os.homedir(), registry.slice(2));
  const data = JSON.parse(fs.readFileSync(registry, 'utf8'));
  const matches = (data.stations || []).filter((station) => station.id === provider.slice('ollama-'.length));
  if (matches.length === 0 || (matches.length === 1 && !Object.hasOwn(matches[0], 'context'))) return null;
  const context = matches.length === 1 && matches[0].context;
  if (!Number.isSafeInteger(context) || context < 1024) {
    throw new Error(`Ollama station requires an integer context in stations.json: ${provider}`);
  }
  return { model_context_window: context, model_auto_compact_token_limit: Math.floor(context * 90 / 100) };
}

module.exports = { ollamaContextConfig };
