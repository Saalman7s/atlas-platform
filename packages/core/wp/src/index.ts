import { createHmac, timingSafeEqual } from 'node:crypto';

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
