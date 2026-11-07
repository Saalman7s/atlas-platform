// پین‌کردن دستگاه کنسول (مدل ConsoleDevice) — DESIGN.md §۱ تصمیم ۶، T2.
// کد پیامکی به‌تنهایی روی دستگاه ناشناخته کار نمی‌کند: deviceHash از یک راز
// تصادفی در کوکی httpOnly ساخته می‌شود، نه از User-Agent/IP (قابل جعل‌اند).
import type { NextRequest } from 'next/server'
import { createHash, randomBytes } from 'crypto'

export const DEVICE_COOKIE = 'console_device'

export function deviceHashOf(secret: string): string {
  return createHash('sha256').update(secret).digest('hex')
}

export function newDeviceSecret(): string {
  return randomBytes(32).toString('hex')
}

export function readDeviceSecret(req: NextRequest): string | null {
  return req.cookies.get(DEVICE_COOKIE)?.value ?? null
}
