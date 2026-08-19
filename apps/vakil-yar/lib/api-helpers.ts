// Source: apps/etebar/lib/api-helpers.ts (زیرمجموعه‌ی لازم برای این اپ)
import { NextResponse } from 'next/server'

export function jsonError(message: string, status = 400) {
  return NextResponse.json({ success: false, error: message }, { status })
}
