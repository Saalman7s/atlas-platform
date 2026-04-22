import { NextRequest } from 'next/server'
import { jwtVerify, SignJWT } from 'jose'

const JWT_SECRET = new TextEncoder().encode(
  process.env.NEXTAUTH_SECRET || 'fallback-secret-key'
)

export interface PersonnelSession {
  personnelId: string
  nationalCode: string
  mobile?: string
  role: 'PERSONNEL'
}

export async function getPersonnelSession(
  req: NextRequest
): Promise<PersonnelSession | null> {
  const token = req.cookies.get('personnel_token')?.value
  if (!token) return null
  try {
    const { payload } = await jwtVerify(token, JWT_SECRET)
    return payload as unknown as PersonnelSession
  } catch {
    return null
  }
}

export async function createPersonnelToken(data: PersonnelSession): Promise<string> {
  return new SignJWT({ ...data })
    .setProtectedHeader({ alg: 'HS256' })
    .setExpirationTime('7d')
    .sign(JWT_SECRET)
}
