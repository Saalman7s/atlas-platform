import { NextRequest, NextResponse } from 'next/server';
import { createAccount } from '@/lib/create-account';

// Canonical account-creation route. User + BASIC subscription are created in
// one transaction by createAccount(); see lib/create-account.ts.
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { email, password, name, phone } = body;

    if (!email || !password || !name) {
      return NextResponse.json(
        { message: 'Email, password and name are required.' },
        { status: 400 },
      );
    }

    const result = await createAccount({ name, email, phone, password });

    if (result.status === 'exists-verified') {
      return NextResponse.json(
        { message: 'Email is already registered.' },
        { status: 409 },
      );
    }

    if (result.status === 'exists-unverified') {
      return NextResponse.json(
        { message: 'Verification email resent. Please check your email.' },
        { status: 200 },
      );
    }

    return NextResponse.json(
      { message: 'Registration successful. Check your email to verify your account.' },
      { status: 200 },
    );
  } catch (err: unknown) {
    console.error('Signup error:', err);
    return NextResponse.json(
      { message: 'Registration failed. Please try again later.' },
      { status: 500 },
    );
  }
}
