import { NextRequest, NextResponse } from 'next/server';
import { createAccount } from '@/lib/create-account';
import { z } from 'zod';

// DEPRECATED alias of POST /api/auth/signup (consolidation card 07). It keeps
// its own request/response contract because it may have callers outside this
// repo. Remove it only after production logs show zero "[deprecated]" hits.
const registerSchema = z.object({
  name: z.string().min(3),
  email: z.string().email(),
  phone: z.string().regex(/^(\d{10}|\d{11})$/),
  password: z.string().min(6),
});

export async function POST(request: NextRequest) {
  console.warn('[deprecated] POST /api/auth/register');
  try {
    const body = await request.json();
    const result = registerSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        { message: 'داده‌های ارسالی نامعتبر است' },
        { status: 400 },
      );
    }

    // verification: 'skip' -- register never sent mail and must not start now.
    const account = await createAccount(result.data, { verification: 'skip' });

    if (account.status !== 'created') {
      return NextResponse.json(
        { message: 'این ایمیل قبلاً ثبت شده است' },
        { status: 409 },
      );
    }

    return NextResponse.json(
      { message: 'ثبت‌نام موفق متشکریم!', userId: account.userId },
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
