import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import authOptions from '@/app/api/auth/[...nextauth]/auth-options';

// Aatilis does not have a separate permissions system
export async function GET(
  _request: Request,
  _context: { params: Promise<{ id: string }> },
) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ message: 'Unauthorized request' }, { status: 401 });
  }
  return NextResponse.json(
    { message: 'Permission management is not supported in this version.' },
    { status: 404 },
  );
}

export async function PUT() {
  return NextResponse.json(
    { message: 'Permission management is not supported in this version.' },
    { status: 400 },
  );
}

export async function DELETE() {
  return NextResponse.json(
    { message: 'Permission management is not supported in this version.' },
    { status: 400 },
  );
}
