'use strict';

const crypto = require('node:crypto');

/**
 * Card 30's `must:`: "هر سه هدر X-Console-Unlock با کلاس درست (write /
 * destructive / spawn) می‌خواهند و **سرویس خودش** HMAC کارت ۲۹ را چک
 * می‌کند." — this is an INDEPENDENT re-implementation of
 * `apps/smart-org/lib/console/auth/token.ts`'s `verifyUnlockToken`, not a
 * shared library (that file's own comment already says why: two separate
 * processes/runtimes, ported not imported). The wire format must stay
 * byte-identical with that file:
 *
 *   base64url(`${userId}|${verbClass}|${exp}`) + "." + HMAC-SHA256(secret, payloadBytes) [base64url]
 *
 * where `secret` is `SESSION_CONSOLE_TOKEN` — the SAME shared secret this
 * service already requires at startup for `Authorization: Bearer`, reused
 * deliberately (one shared secret between the two processes, not a
 * second one to provision and keep in sync).
 *
 * Unlike the app-side version, this function has no independent
 * `expectedUserId` to compare against — the service has no session/cookie
 * of its own; the token itself IS the only proof of which human issued
 * the request, which is exactly why the caller uses the returned `userId`
 * as the key into this service's own per-user write-rate-limiters
 * (server.js) instead of trusting anything else in the request.
 */
const VERB_CLASSES = new Set(['read', 'write', 'destructive', 'spawn']);

function verifyUnlockToken(token, requiredClass, secret) {
  if (!token || typeof token !== 'string') return null;
  const dot = token.indexOf('.');
  if (dot === -1) return null;
  const payloadB64 = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  if (!payloadB64 || !sig) return null;

  let payloadRaw;
  try {
    payloadRaw = Buffer.from(payloadB64, 'base64url');
  } catch {
    return null;
  }

  const expectedSig = crypto.createHmac('sha256', secret).update(payloadRaw).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  const parts = payloadRaw.toString('utf8').split('|');
  if (parts.length !== 3) return null;
  const [userId, verbClass, expStr] = parts;
  const exp = Number(expStr);
  if (!userId || !verbClass || !Number.isFinite(exp)) return null;
  if (!VERB_CLASSES.has(verbClass)) return null;
  if (exp < Date.now()) return null;
  if (verbClass !== requiredClass) return null;

  return { userId, verbClass, exp };
}

module.exports = { verifyUnlockToken, VERB_CLASSES };
