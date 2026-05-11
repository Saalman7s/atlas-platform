import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import prisma from '@/lib/prisma';
import { sendEmail } from '@/services/send-email';

async function sendVerificationEmail(userId: string, email: string, name: string) {
  const token = crypto.randomBytes(32).toString('hex');

  await prisma.verificationToken.create({
    data: {
      identifier: userId,
      token,
      expires: new Date(Date.now() + 1 * 60 * 60 * 1000), // 1 hour
    },
  });

  const verificationUrl = `${process.env.NEXTAUTH_URL}/verify-email?token=${token}`;

  await sendEmail({
    to: email,
    subject: 'Account Activation',
    content: {
      title: `Hello, ${name}`,
      subtitle: 'Click the link below to verify your email address and activate your account.',
      buttonLabel: 'Activate account',
      buttonUrl: verificationUrl,
      description: 'This link is valid for 1 hour. If you did not request this email, you can safely ignore it.',
    },
  });
}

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

    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      if (!existingUser.emailVerified) {
        // Resend verification email for unverified user
        await prisma.verificationToken.deleteMany({
          where: { identifier: existingUser.id },
        });
        await sendVerificationEmail(existingUser.id, existingUser.email, existingUser.name);
        return NextResponse.json(
          { message: 'Verification email resent. Please check your email.' },
          { status: 200 },
        );
      }
      return NextResponse.json(
        { message: 'Email is already registered.' },
        { status: 409 },
      );
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await prisma.user.create({
      data: {
        email,
        password: hashedPassword,
        name,
        phone: phone || null,
        role: 'USER',
        emailVerified: false,
        isActive: true,
      },
    });

    await sendVerificationEmail(user.id, user.email, user.name);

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
