import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import authOptions from '@/app/api/auth/[...nextauth]/auth-options';

const ROLES: Record<string, object> = {
  USER: { id: 'USER', name: 'User', slug: 'user', description: 'Regular user', isDefault: true, isProtected: true, permissions: [] },
  ADMIN: { id: 'ADMIN', name: 'Admin', slug: 'admin', description: 'System administrator', isDefault: false, isProtected: true, permissions: [] },
  SUPPORT: { id: 'SUPPORT', name: 'Support', slug: 'support', description: 'Support staff', isDefault: false, isProtected: true, permissions: [] },
};

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const session = await getServerSession(authOptions);

    if (!session) {
      return NextResponse.json(
        { message: 'Unauthorized request' },
        { status: 401 },
      );
    }

    const { id } = await params;
    const role = ROLES[id.toUpperCase()];

    if (!role) {
      return NextResponse.json({ message: 'Role not found' }, { status: 404 });
    }

    return NextResponse.json(role);
  } catch {
    return NextResponse.json(
      { message: 'Oops! Something went wrong. Please try again in a moment.' },
      { status: 500 },
    );
  }
}

// PUT / DELETE: Not supported — roles are enum values
export async function PUT() {
  return NextResponse.json(
    { message: 'Role modification is not supported. Roles are enum values.' },
    { status: 400 },
  );
}

export async function DELETE() {
  return NextResponse.json(
    { message: 'Role deletion is not supported. Roles are enum values.' },
    { status: 400 },
  );
}
