import { NextRequest, NextResponse } from 'next/server';
import { verifyZibalPayment } from '@aatilis/zibal';
import prisma from '@/lib/prisma';

export const runtime = 'nodejs';

/**
 * GET /api/payment/zibal/verify
 * زیبال کاربر را به این آدرس با query params برمی‌گرداند — همیشه سمت سرور verify می‌کنیم،
 * هرگز فقط به query param success اعتماد نمی‌کنیم.
 */
export async function GET(req: NextRequest) {
  const trackId = req.nextUrl.searchParams.get('trackId');
  const successParam = req.nextUrl.searchParams.get('success');
  const baseUrl = process.env.NEXTAUTH_URL ?? req.nextUrl.origin;
  const failUrl = `${baseUrl}/dashboard/marketplace?payment=failed`;
  const successUrl = `${baseUrl}/dashboard/marketplace?payment=success`;

  if (!trackId) return NextResponse.redirect(failUrl);

  const [pluginOrder, designOrder] = await Promise.all([
    prisma.pluginPurchase.findUnique({ where: { zibalTrackId: trackId } }),
    prisma.designOrder.findUnique({ where: { zibalTrackId: trackId } }),
  ]);
  const order = pluginOrder ?? designOrder;
  if (!order) return NextResponse.redirect(failUrl);

  // idempotency: اگر قبلاً موفق پردازش شده، دوباره verify نکن
  if (order.paymentStatus === 'COMPLETED') return NextResponse.redirect(successUrl);

  const markFailed = async () => {
    if (pluginOrder) {
      await prisma.pluginPurchase.update({ where: { id: pluginOrder.id }, data: { paymentStatus: 'FAILED' } });
    } else if (designOrder) {
      await prisma.designOrder.update({ where: { id: designOrder.id }, data: { paymentStatus: 'FAILED', status: 'CANCELLED' } });
    }
  };

  if (successParam != null && Number(successParam) !== 1) {
    await markFailed();
    return NextResponse.redirect(failUrl);
  }

  const verifyResult = await verifyZibalPayment(trackId);
  if (!verifyResult.paid) {
    await markFailed();
    return NextResponse.redirect(failUrl);
  }

  if (pluginOrder) {
    const plugin = await prisma.plugin.findUniqueOrThrow({ where: { id: pluginOrder.pluginId } });
    await prisma.$transaction([
      prisma.pluginPurchase.update({
        where: { id: pluginOrder.id },
        data: { paymentStatus: 'COMPLETED', zibalRefNumber: verifyResult.refNumber, paidAmount: plugin.price },
      }),
      prisma.plugin.update({ where: { id: plugin.id }, data: { downloads: { increment: 1 } } }),
    ]);
  } else if (designOrder) {
    const pkg = await prisma.designPackage.findUniqueOrThrow({ where: { id: designOrder.packageId } });
    await prisma.designOrder.update({
      where: { id: designOrder.id },
      data: {
        paymentStatus: 'COMPLETED',
        zibalRefNumber: verifyResult.refNumber,
        paidAmount: pkg.price,
        status: 'PAID',
      },
    });
  }

  return NextResponse.redirect(successUrl);
}
