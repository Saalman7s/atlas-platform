import { NextRequest, NextResponse } from 'next/server';
import { verifyWooWebhookSignature, type WooOrderPayload } from '@aatilis/woocommerce';
import prisma from '@/lib/prisma';
import { systemLog } from '@/services/system-log';

export const runtime = 'nodejs';

/**
 * POST /api/webhooks/woocommerce
 * دریافت webhook سفارش از فروشگاه اصلی WooCommerce (aatilis.ir).
 * امضا با HMAC-SHA256 (base64) روی بدنه‌ی خام درخواست تایید می‌شود.
 */
export async function POST(request: NextRequest) {
  const secret = process.env.WOO_WEBHOOK_SECRET;
  if (!secret) {
    console.error('[WooCommerce webhook] WOO_WEBHOOK_SECRET not configured');
    return NextResponse.json({ error: 'Webhook not configured' }, { status: 500 });
  }

  const rawBody = await request.text();
  const signature = request.headers.get('x-wc-webhook-signature');

  if (!verifyWooWebhookSignature(rawBody, signature, secret)) {
    return NextResponse.json({ error: 'Invalid signature' }, { status: 401 });
  }

  const topic = request.headers.get('x-wc-webhook-topic') ?? 'unknown';

  // WooCommerce sends an empty ping payload when the webhook is first created
  if (!rawBody) {
    return NextResponse.json({ success: true, message: 'Webhook ping received' });
  }

  let order: WooOrderPayload;
  try {
    order = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 });
  }

  if (!order?.id) {
    return NextResponse.json({ error: 'Missing order id' }, { status: 400 });
  }

  const email = order.billing?.email?.toLowerCase();
  const user = email ? await prisma.user.findUnique({ where: { email } }) : null;

  if (user && user.wooOrderId !== order.id) {
    try {
      await prisma.user.update({ where: { id: user.id }, data: { wooOrderId: order.id } });
    } catch (err) {
      // wooOrderId already linked to another user (duplicate webhook delivery, or conflict) — log and continue
      console.error('[WooCommerce webhook] Failed to link wooOrderId:', err);
    }
  }

  await systemLog({
    userId: user?.id,
    action: `WOO_ORDER_${topic.toUpperCase().replace(/\./g, '_')}`,
    entity: 'WooOrder',
    entityId: String(order.id),
    details: {
      topic,
      status: order.status,
      email,
      total: order.total,
      lineItems: order.line_items?.map((li) => ({ name: li.name, sku: li.sku, quantity: li.quantity })),
    },
  });

  return NextResponse.json({ success: true });
}
