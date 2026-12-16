#!/usr/bin/env node
/**
 * TypeSafe (Jev) connection test.
 *
 * Reads TYPESAFE_API_KEY from the runtime environment and calls
 * GET {TYPESAFE_BASE_URL}/v1/models to verify the key.
 *
 * Usage:
 *   pnpm typesafe:check
 *   TYPESAFE_API_KEY=... node scripts/dev/typesafe-connection-test.mjs
 *
 * The key is never printed. Exit codes: 0 = ok, 1 = request failed,
 * 2 = key missing or malformed.
 */

const baseUrl = (process.env.TYPESAFE_BASE_URL ?? 'https://api.typesafe.ai').replace(/\/+$/, '');
const apiKey = process.env.TYPESAFE_API_KEY?.trim();

if (!apiKey) {
  console.error(
    'TYPESAFE_API_KEY is not set. Add it to the git-ignored .env.local ' +
      'or export it in the runtime, then retry.',
  );
  process.exit(2);
}

if (/[\s\x00-\x1f\x7f]/.test(apiKey) || /[^\x21-\x7e]/.test(apiKey)) {
  console.error('TYPESAFE_API_KEY has invalid characters (whitespace, control or non-ASCII).');
  process.exit(2);
}

let response;
try {
  response = await fetch(`${baseUrl}/v1/models`, {
    headers: { Authorization: `Bearer ${apiKey}` },
    signal: AbortSignal.timeout(15_000),
  });
} catch (error) {
  console.error(`TypeSafe connection failed: ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
}

const body = await response.text();

if (!response.ok) {
  console.error(`TypeSafe connection failed: HTTP ${response.status}`);
  if (body) console.error(body.slice(0, 500));
  process.exit(1);
}

console.log('TypeSafe connection OK');
if (body) {
  try {
    const models = JSON.parse(body);
    const list = Array.isArray(models?.data) ? models.data : models;
    console.log(`Models available: ${Array.isArray(list) ? list.length : 'unknown'}`);
  } catch {
    console.log('Response was not JSON (but the request succeeded).');
  }
}
