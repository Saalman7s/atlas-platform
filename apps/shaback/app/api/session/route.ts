import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';

// این کوکی فقط برای proxy.ts (چک is_active در middleware) استفاده می‌شود.
// درخواست‌های واقعی به بک‌اند همچنان با Authorization header از localStorage انجام می‌شوند.
const COOKIE_NAME = 'token';
const COOKIE_MAX_AGE = 60 * 60 * 24 * 7; // 7 روز — هم‌راستا با ACCESS_TOKEN_EXPIRE_MINUTES بک‌اند

export async function POST(request: NextRequest) {
  const { token } = await request.json();

  if (!token || typeof token !== 'string') {
    return NextResponse.json({ error: 'token is required' }, { status: 400 });
  }

  const store = await cookies();
  store.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: COOKIE_MAX_AGE,
  });

  return NextResponse.json({ ok: true });
}

export async function DELETE() {
  const store = await cookies();
  store.delete(COOKIE_NAME);
  return NextResponse.json({ ok: true });
}
