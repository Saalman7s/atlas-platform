import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import authOptions from '@/app/api/auth/[...nextauth]/auth-options';

// UserRole enum values in Aatilis (defined in Prisma schema, not a DB table)
const ROLES = [
  { id: 'USER', name: 'User', slug: 'user' },
  { id: 'ADMIN', name: 'Admin', slug: 'admin' },
  { id: 'SUPPORT', name: 'Support', slug: 'support' },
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

    return NextResponse.json(ROLES);
  } catch {
    return NextResponse.json(
      { message: 'Oops! Something went wrong. Please try again in a moment.' },
      { status: 500 },
    );
  }
}
