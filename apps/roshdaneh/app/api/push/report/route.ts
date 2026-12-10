import { NextResponse } from 'next/server'

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const days = Math.min(90, Math.max(1, Number(searchParams.get('days') ?? 7)))
  const since = new Date(Date.now() - days * 86400000)

  const { db } = await import('@/lib/db')
  const groups = await db.pushJob.groupBy({ by: ['status'], where: { createdAt: { gte: since } }, _count: { _all: true } })
  const report: Record<string, number> = { pending: 0, processing: 0, sent: 0, failed: 0 }
  for (const g of groups) report[g.status] = g._count._all
  const total = Object.values(report).reduce((a, b) => a + b, 0)
  return NextResponse.json({ days, total, ...report })
}
