import { createHmac, timingSafeEqual } from 'node:crypto';

/**
 * Canonical AIPP webhook signature format: raw lowercase hex HMAC-SHA256,
 * sent as-is in the `X-AIPP-Signature` header (no `sha256=` prefix).
 */
export function buildAippWebhookSignature(payload: string, secret: string): string {
  return createHmac('sha256', secret).update(payload).digest('hex');
}

export function verifyAippWebhookSignature(
  payload: string,
  signature: string,
  secret: string,
): boolean {
  if (!signature) {
    return false;
  }

  const expected = buildAippWebhookSignature(payload, secret);
  const expectedBuffer = Buffer.from(expected, 'utf8');
  const signatureBuffer = Buffer.from(signature, 'utf8');

  if (expectedBuffer.length !== signatureBuffer.length) {
    return false;
  }

  return timingSafeEqual(expectedBuffer, signatureBuffer);
}

export interface SendAippWebhookOptions {
  /** Per-attempt timeout in ms. Default 15000. */
  timeoutMs?: number;
  /** Number of attempts including the first. Default 3. */
  attempts?: number;
  /** Base delay in ms for exponential backoff between attempts. Default 500. */
  backoffMs?: number;
}

export interface SendAippWebhookResult {
  success: boolean;
  status?: number;
  attempts: number;
  error?: string;
}

/**
 * Sends a signed AIPP webhook with a per-attempt timeout and exponential
 * backoff retry. Never throws — callers should inspect `success` and log
 * `error` themselves (this package has no logging dependency).
 */
export async function sendAippWebhook(
  webhookUrl: string,
  payload: Record<string, unknown>,
  secret: string,
  options: SendAippWebhookOptions = {},
): Promise<SendAippWebhookResult> {
  const { timeoutMs = 15000, attempts = 3, backoffMs = 500 } = options;
  const body = JSON.stringify(payload);
  const signature = buildAippWebhookSignature(body, secret);

  let lastError = 'Unknown error';

  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      const response = await fetch(webhookUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-AIPP-Signature': signature,
        },
        body,
        signal: AbortSignal.timeout(timeoutMs),
      });

      if (response.ok) {
        return { success: true, status: response.status, attempts: attempt };
      }

      lastError = `HTTP ${response.status}`;
    } catch (error) {
      lastError = error instanceof Error ? error.message : String(error);
    }

    if (attempt < attempts) {
      await new Promise((resolve) => setTimeout(resolve, backoffMs * 2 ** (attempt - 1)));
    }
  }

  return { success: false, attempts, error: lastError };
}
