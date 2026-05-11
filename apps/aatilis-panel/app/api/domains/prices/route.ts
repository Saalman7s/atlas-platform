import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '../../auth/[...nextauth]/auth-options';
import { iranServerClient } from '@/lib/apis/iranserver';

export const runtime = 'nodejs';
// Cache prices for 1 hour (they don't change often)
export const revalidate = 3600;

/**
 * GET /api/domains/prices
 * Return TLD pricing from IranServer. Values are in Rial.
 */
export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const prices = await iranServerClient.getPrices();
    return NextResponse.json({ prices });
  } catch (error) {
    console.error('Prices fetch error:', error);
    return NextResponse.json({ error: 'خطا در دریافت قیمت‌ها' }, { status: 500 });
  }
}
