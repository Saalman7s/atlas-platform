import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/auth-options';
import { requestZibalPayment } from '@aatilis/zibal';
import prisma from '@/lib/prisma';

export const runtime = 'nodejs';

type OrderType = 'plugin' | 'design';

/**
 * POST /api/payment/zibal/request
 * Body: { type: 'plugin' | 'design', orderId: string }
 * Starts a Zibal payment for a pending PluginPurchase / DesignOrder owned by the caller.
 */
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { type, orderId } = (await request.json()) as { type?: OrderType; orderId?: string };
    if (type !== 'plugin' && type !== 'design') {
      return NextResponse.json({ error: 'Invalid order type' }, { status: 400 });
    }
    if (!orderId) {
      return NextResponse.json({ error: 'orderId is required' }, { status: 400 });
    }

    const order =
      type === 'plugin'
        ? await prisma.pluginPurchase.findUnique({ where: { id: orderId } })
        : await prisma.designOrder.findUnique({ where: { id: orderId } });

    if (!order || order.userId !== session.user.id) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    if (order.paymentStatus === 'COMPLETED') {
      return NextResponse.json({ error: 'Order already paid' }, { status: 409 });
    }

    // paidAmount روی رکورد سفارش تا قبل از تایید پرداخت صفر است، پس مبلغ واقعی رو از
    // رکورد مرجع (Plugin / DesignPackage) می‌خونیم — همیشه به تومان
    const amountToman =
      type === 'plugin'
        ? (await prisma.plugin.findUniqueOrThrow({ where: { id: (order as { pluginId: string }).pluginId } })).price
        : (await prisma.designPackage.findUniqueOrThrow({ where: { id: (order as { packageId: string }).packageId } })).price;

    const baseUrl = process.env.NEXTAUTH_URL ?? request.nextUrl.origin;
    const callbackUrl = `${baseUrl}/api/payment/zibal/verify`;

    const result = await requestZibalPayment({
      amountRial: amountToman * 10,
      callbackUrl,
      description: type === 'plugin' ? 'خرید افزونه از فروشگاه یوزیفای' : 'سفارش طراحی یوزیفای',
      orderId: `${type}:${order.id}`,
    });

    if (!result.ok || !result.trackId || !result.paymentUrl) {
      return NextResponse.json({ error: result.error ?? 'خطا در اتصال به درگاه پرداخت' }, { status: 502 });
    }

    if (type === 'plugin') {
      await prisma.pluginPurchase.update({ where: { id: order.id }, data: { zibalTrackId: result.trackId } });
    } else {
      await prisma.designOrder.update({ where: { id: order.id }, data: { zibalTrackId: result.trackId } });
    }

    return NextResponse.json({ success: true, paymentUrl: result.paymentUrl });
  } catch (error) {
    console.error('Zibal payment request error:', error);
    return NextResponse.json({ error: 'Failed to start payment' }, { status: 500 });
  }
}
