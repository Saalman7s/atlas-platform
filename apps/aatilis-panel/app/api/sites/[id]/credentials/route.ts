// src/app/api/sites/[id]/credentials/route.ts
import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { resolveAuthContext } from '@/lib/authz';

export const runtime = 'nodejs';

// ─── GET /api/sites/[id]/credentials ──────────────────────────────────────────
//
// نمایش یک‌باره‌ی اطلاعات ورود ادمین وردپرس. username همیشه قابل مشاهده‌ست،
// اما password فقط در همین یک درخواست برگردونده می‌شه و بلافاصله در همون
// تراکنش در دیتابیس null می‌شه - بعد از این هیچ‌جا (نه از پنل، نه از دیتابیس)
// قابل بازیابی نیست؛ کاربر باید همون لحظه ذخیره‌اش کنه.

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const auth = await resolveAuthContext(request);
    if (!auth?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await context.params;

    const site = await prisma.site.findUnique({
      where: { id },
      select: { id: true, userId: true, wpAdminUser: true, wpAdminPasswordOnce: true },
    });

    if (!site) {
      return NextResponse.json({ error: 'Site not found' }, { status: 404 });
    }

    if (!auth.isAdmin && site.userId !== auth.id) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    if (!site.wpAdminUser) {
      return NextResponse.json({
        success: true,
        username: null,
        password: null,
        alreadyViewed: false,
        message: 'اطلاعات ورود هنوز آماده نشده (سایت هنوز در حال ساخت است)',
      });
    }

    const password = site.wpAdminPasswordOnce;
    if (password) {
      // پاک کردن اتمیک - همون رکوردی که password غیرخالی داره را null می‌کنیم
      // تا در صورت دو درخواست هم‌زمان، فقط یکی password واقعی رو ببینه
      await prisma.site.updateMany({
        where: { id, wpAdminPasswordOnce: password },
        data: { wpAdminPasswordOnce: null },
      });
    }

    return NextResponse.json({
      success: true,
      username: site.wpAdminUser,
      password,
      alreadyViewed: !password,
    });
  } catch (error) {
    console.error('Get site credentials error:', error);
    return NextResponse.json({ error: 'خطا در دریافت اطلاعات ورود' }, { status: 500 });
  }
}
