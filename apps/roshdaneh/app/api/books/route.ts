import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const q = searchParams.get('q')?.trim() ?? ''
  const page = Math.max(1, Number(searchParams.get('page') ?? 1))
  const limit = Math.min(50, Number(searchParams.get('limit') ?? 20))

  const where = q
    ? {
        OR: [
          { title: { contains: q, mode: 'insensitive' as const } },
          { author: { contains: q, mode: 'insensitive' as const } },
          { searchText: { contains: q, mode: 'insensitive' as const } },
        ],
      }
    : {}

  const [books, total] = await Promise.all([
    db.book.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
    db.book.count({ where }),
  ])

  return NextResponse.json({ books, total, page, limit })
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await req.json()
  const { title, author, isbn, description, coverUrl, publishedYear, publisher, pages } = body

  if (!title || !author) {
    return NextResponse.json({ error: 'title and author are required' }, { status: 400 })
  }

  const searchText = `${title} ${author}`.toLowerCase()

  const book = await db.book.create({
    data: {
      title,
      author,
      isbn: isbn || null,
      description: description || null,
      coverUrl: coverUrl || null,
      publishedYear: publishedYear ? Number(publishedYear) : null,
      publisher: publisher || null,
      pages: pages ? Number(pages) : null,
      searchText,
      createdById: session.user.id,
    },
  })

  return NextResponse.json({ book }, { status: 201 })
}
