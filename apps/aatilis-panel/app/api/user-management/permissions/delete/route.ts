import { NextResponse } from 'next/server';

// Aatilis does not have a separate permissions system
export async function DELETE() {
  return NextResponse.json(
    { message: 'Permission management is not supported in this version.' },
    { status: 400 },
  );
}
