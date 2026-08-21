import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/auth-options';
import { getActivePricingPlans } from '@/lib/pricing';

export const runtime = 'nodejs';

/**
 * GET /api/plans
 * پلن‌های قیمت‌گذاری فعال (قیمت سالانه به تومان + محدودیت‌ها + فهرست امکانات)
 * منبع صحت داده: جدول pricing_plans — همان‌جایی که پنل ادمین آینده قرار است ویرایش کند.
 */
export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const plans = await getActivePricingPlans();
    return NextResponse.json({ plans });
  } catch {
    return NextResponse.json({ message: 'خطایی رخ داد' }, { status: 500 });
  }
}
