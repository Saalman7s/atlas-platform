import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import authOptions from '@/app/api/auth/[...nextauth]/auth-options';

// UserRole enum values in Aatilis (defined in Prisma schema, not a DB table)
const ROLES = [
  { id: 'USER', name: 'User', slug: 'user', description: 'Regular user', isDefault: true, isProtected: true, permissions: [] },
  { id: 'ADMIN', name: 'Admin', slug: 'admin', description: 'System administrator', isDefault: false, isProtected: true, permissions: [] },
  { id: 'SUPPORT', name: 'Support', slug: 'support', description: 'Support staff', isDefault: false, isProtected: true, permissions: [] },
];

export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions);

    if (!session) {
      return NextResponse.json(
        { message: 'Unauthorized request' },
        { status: 401 },
      );
    }

    const { searchParams } = new URL(request.url);
    const query = searchParams.get('query') || '';
    const page = Number(searchParams.get('page') || 1);
    const limit = Number(searchParams.get('limit') || 10);

    const filtered = ROLES.filter((r) =>
      r.name.toLowerCase().includes(query.toLowerCase()),
    );

    return NextResponse.json({
      data: filtered.slice((page - 1) * limit, page * limit),
      pagination: { total: filtered.length, page },
      empty: filtered.length === 0,
    });
  } catch {
    return NextResponse.json(
      { message: 'Oops! Something went wrong. Please try again in a moment.' },
      { status: 500 },
    );
  }
}

// POST: Not supported — roles are defined as enum in Aatilis schema
export async function POST() {
  return NextResponse.json(
    { message: 'Role creation is not supported. Roles are defined as enum values (USER, ADMIN, SUPPORT).' },
    { status: 400 },
  );
}
