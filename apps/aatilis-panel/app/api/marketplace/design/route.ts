import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/auth-options';
import prisma from '@/lib/prisma';

export const runtime = 'nodejs';

/**
 * GET /api/marketplace/design
 * Get all design packages
 */
export async function GET(request: NextRequest) {
  try {
    const packages = await prisma.designPackage.findMany({
      select: {
        id: true,
        name: true,
        slug: true,
        price: true,
        deliveryDays: true,
        features: true,
        description: true,
      },
      orderBy: { price: 'asc' },
    });

    return NextResponse.json({
      success: true,
      packages,
      count: packages.length,
    });
  } catch (error) {
    console.error('Get design packages error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch design packages' },
      { status: 500 },
    );
  }
}

/**
 * POST /api/marketplace/design/order
 * Create a design order
 */
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 },
      );
    }

    const { packageId, siteId, description } = await request.json();

    if (!packageId) {
      return NextResponse.json(
        { error: 'Package ID is required' },
        { status: 400 },
      );
    }

    // Get package details
    const designPackage = await prisma.designPackage.findUnique({
      where: { id: packageId },
    });

    if (!designPackage) {
      return NextResponse.json(
        { error: 'Package not found' },
        { status: 404 },
      );
    }

    // Verify site ownership if provided
    if (siteId) {
      const site = await prisma.site.findUnique({
        where: { id: siteId },
      });

      if (!site || site.userId !== session.user.id) {
        return NextResponse.json(
          { error: 'Access denied' },
          { status: 403 },
        );
      }
    }

    // Create design order
    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() + designPackage.deliveryDays);

    const order = await prisma.designOrder.create({
      data: {
        userId: session.user.id,
        packageId,
        siteId: siteId || null,
        status: 'PAYMENT_PENDING',
        paidAmount: 0,
        dueDate,
      },
    });

    return NextResponse.json({
      success: true,
      order,
      total: designPackage.price,
      message: 'Design order created. Please proceed to payment.',
    });
  } catch (error) {
    console.error('Create design order error:', error);
    return NextResponse.json(
      { error: 'Failed to create design order' },
      { status: 500 },
    );
  }
}
