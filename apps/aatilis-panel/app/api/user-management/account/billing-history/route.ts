import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { prisma } from '@/lib/prisma';
import authOptions from '@/app/api/auth/[...nextauth]/auth-options';

export interface BillingHistoryItem {
  id: string;
  type: 'plugin' | 'design';
  title: string;
  amount: number;
  status: string;
  trackId: string | null;
  refNumber: string | null;
  createdAt: string;
}

/**
 * GET /api/user-management/account/billing-history
 * Self-scoped payment history for the current user, built from
 * PluginPurchase and DesignOrder (the only per-user payment records
 * this schema tracks — there is no generic transactions table).
 */
export async function GET() {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.id) {
      return NextResponse.json({ message: 'Unauthorized request' }, { status: 401 });
    }

    const [pluginPurchases, designOrders] = await Promise.all([
      prisma.pluginPurchase.findMany({
        where: { userId: session.user.id },
        select: {
          id: true,
          paidAmount: true,
          paymentStatus: true,
          zibalTrackId: true,
          zibalRefNumber: true,
          createdAt: true,
          plugin: { select: { name: true } },
        },
      }),
      prisma.designOrder.findMany({
        where: { userId: session.user.id },
        select: {
          id: true,
          paidAmount: true,
          paymentStatus: true,
          zibalTrackId: true,
          zibalRefNumber: true,
          createdAt: true,
          package: { select: { name: true } },
        },
      }),
    ]);

    const items: BillingHistoryItem[] = [
      ...pluginPurchases.map((purchase) => ({
        id: purchase.id,
        type: 'plugin' as const,
        title: purchase.plugin.name,
        amount: purchase.paidAmount,
        status: purchase.paymentStatus,
        trackId: purchase.zibalTrackId,
        refNumber: purchase.zibalRefNumber,
        createdAt: purchase.createdAt.toISOString(),
      })),
      ...designOrders.map((order) => ({
        id: order.id,
        type: 'design' as const,
        title: order.package.name,
        amount: order.paidAmount,
        status: order.paymentStatus,
        trackId: order.zibalTrackId,
        refNumber: order.zibalRefNumber,
        createdAt: order.createdAt.toISOString(),
      })),
    ].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));

    return NextResponse.json({ items });
  } catch {
    return NextResponse.json({ message: 'خطایی رخ داد' }, { status: 500 });
  }
}
