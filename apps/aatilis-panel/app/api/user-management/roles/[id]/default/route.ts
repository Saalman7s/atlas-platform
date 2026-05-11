import { NextResponse } from 'next/server';

// Not supported — roles are enum values in Aatilis schema, no "default" concept
export async function PATCH() {
  return NextResponse.json(
    { message: 'Setting default role is not supported. Roles are enum values (USER, ADMIN, SUPPORT).' },
    { status: 400 },
  );
}
