import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import authOptions from '@/app/api/auth/[...nextauth]/auth-options';

// Aatilis does not have a separate permissions system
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
    const page = Number(searchParams.get('page') || 1);

    return NextResponse.json({
      data: [],
      pagination: { total: 0, page },
      empty: true,
    });
  } catch {
    return NextResponse.json(
      { message: 'Oops! Something went wrong. Please try again in a moment.' },
      { status: 500 },
    );
  }
}

export async function POST() {
  return NextResponse.json(
    { message: 'Permission management is not supported in this version.' },
    { status: 400 },
  );
}
