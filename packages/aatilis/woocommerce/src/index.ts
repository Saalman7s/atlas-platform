/**
 * WooCommerce Webhook verification
 *
 * WooCommerce signs webhook payloads as:
 *   base64_encode(hash_hmac('sha256', $payload, $secret, true))
 * sent in the `X-WC-Webhook-Signature` header. Verify against the RAW request
 * body (before JSON.parse) — re-serializing would produce a different signature.
 *
 * Docs: https://woocommerce.github.io/woocommerce-rest-api-docs/#webhooks
 */

import { createHmac, timingSafeEqual } from 'node:crypto';

export function verifyWooWebhookSignature(rawBody: string, signatureHeader: string | null, secret: string): boolean {
  if (!signatureHeader || !secret) return false;

  const expected = createHmac('sha256', secret).update(rawBody, 'utf8').digest('base64');

  const expectedBuffer = Buffer.from(expected, 'utf8');
  const signatureBuffer = Buffer.from(signatureHeader, 'utf8');
  if (expectedBuffer.length !== signatureBuffer.length) return false;

  return timingSafeEqual(expectedBuffer, signatureBuffer);
}

export interface WooOrderBilling {
  email?: string;
  first_name?: string;
  last_name?: string;
}

export interface WooOrderLineItem {
  name: string;
  product_id: number;
  sku?: string;
  quantity: number;
}

/** Minimal subset of the WooCommerce order payload we actually read */
export interface WooOrderPayload {
  id: number;
  status: string;
  billing?: WooOrderBilling;
  line_items?: WooOrderLineItem[];
  date_created?: string;
  total?: string;
}
