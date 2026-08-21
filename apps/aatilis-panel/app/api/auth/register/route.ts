import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import prisma from '@/lib/prisma';
import { getPricingPlan } from '@/lib/pricing';
import { z } from 'zod';

const registerSchema = z.object({
  name: z.string().min(3),
  email: z.string().email(),
  phone: z.string().regex(/^(\d{10}|\d{11})$/),
  password: z.string().min(6),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const result = registerSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        { message: 'داده‌های ارسالی نامعتبر است' },
        { status: 400 },
      );
    }

    const { name, email, phone, password } = result.data;

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      return NextResponse.json(
        { message: 'این ایمیل قبلاً ثبت شده است' },
        { status: 409 },
      );
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user
    const user = await prisma.user.create({
      data: {
        name,
        email,
        phone,
        password: hashedPassword,
        role: 'USER',
      },
    });

    // Create default subscription (BASIC plan, 30-day trial)
    // محدودیت‌ها از pricing_plans خوانده می‌شوند نه hardcode — تا با ویرایش
    // آینده از پنل ادمین هم‌راستا بمانند. اگر به هر دلیلی ردیف BASIC در دیتابیس
    // نبود (وضعیت غیرمنتظره)، به مقادیر فعلی سند فروش به‌عنوان fallback برمی‌گردیم.
    const basicPlan = await getPricingPlan('BASIC');

    await prisma.subscription.create({
      data: {
        userId: user.id,
        plan: 'BASIC',
        diskQuota: basicPlan?.diskQuotaMb ?? 2048,      // 2 GB
        bandwidth: basicPlan?.bandwidthMb ?? 10240,     // 10 GB/month
        sitesLimit: basicPlan?.sitesLimit ?? 1,
        isActive: true,
        expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
      },
    });

    return NextResponse.json(
      { message: 'ثبت‌نام موفق متشکریم!', userId: user.id },
      { status: 201 },
    );
  } catch (error) {
    console.error('Registration error:', error);
    return NextResponse.json(
      { message: 'خطا در ثبت‌نام. لطفاً دوباره تلاش کنید.' },
      { status: 500 },
    );
  }
}
