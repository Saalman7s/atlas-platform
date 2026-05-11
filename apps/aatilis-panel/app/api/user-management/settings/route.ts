import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { prisma } from '@/lib/prisma';
import authOptions from '@/app/api/auth/[...nextauth]/auth-options';

const ROLES = [
  { id: 'USER', name: 'User' },
  { id: 'ADMIN', name: 'Admin' },
  { id: 'SUPPORT', name: 'Support' },
];

export async function GET() {
  try {
    const session = await getServerSession(authOptions);

    if (!session) {
      return NextResponse.json(
        { message: 'Unauthorized request' },
        { status: 401 },
      );
    }

    // Fetch all settings from key-value store
    const settingRows = await prisma.setting.findMany();
    const settings = Object.fromEntries(settingRows.map((s) => [s.key, s.value]));

    return NextResponse.json({ settings, roles: ROLES });
  } catch {
    return NextResponse.json(
      { message: 'Oops! Something went wrong. Please try again in a moment.' },
      { status: 500 },
    );
  }
}
