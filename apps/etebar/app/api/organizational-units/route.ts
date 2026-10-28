import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'
import { z } from 'zod'
import { jsonError } from '@/lib/api-helpers'
import { FULL_ACCESS_ROLES } from '@/lib/authz/roles'
import type { AtlasRole } from '@atlas/auth'

export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.organizationId) {
      return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 401 })
    }
    if (!FULL_ACCESS_ROLES.includes(session.user.role as AtlasRole)) {
      return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 })
    }

    const { searchParams } = new URL(req.url)
    const parentId = searchParams.get('parentId')

    const units = await db.organizationalUnit.findMany({
      where: {
        organizationId: session.user.organizationId,
        parentId: parentId || null,
        isActive: true,
      },
      orderBy: { code: 'asc' },
      select: {
        id: true,
        code: true,
        title: true,
        level: true,
        parentId: true,
        _count: {
          select: { children: true }
        }
      }
    })

    return NextResponse.json({ units })
  } catch (error) {
    console.error('Error fetching organizational units:', error)
    return NextResponse.json({ error: 'خطای سرور' }, { status: 500 })
  }
}

const organizationalUnitSchema = z.object({
  code: z.string().min(1, 'کد واحد الزامی است'),
  title: z.string().min(1, 'عنوان واحد الزامی است'),
  parentId: z.string().nullable().optional(),
  type: z.string().nullable().optional(),
  description: z.string().nullable().optional(),
})

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.organizationId) {
      return jsonError('دسترسی غیرمجاز', 401)
    }
    if (!FULL_ACCESS_ROLES.includes(session.user.role as AtlasRole)) {
      return jsonError('دسترسی غیرمجاز', 403)
    }

    const body = await req.json()
    const parsed = organizationalUnitSchema.safeParse(body)
    
    if (!parsed.success) {
      return jsonError(parsed.error.issues[0]?.message ?? 'داده نامعتبر', 422)
    }

    const data = parsed.data

    // محاسبه level بر اساس parent
    let level = 0
    if (data.parentId) {
      const parent = await db.organizationalUnit.findUnique({
        where: { id: data.parentId },
        select: { level: true, organizationId: true }
      })
      
      if (!parent || parent.organizationId !== session.user.organizationId) {
        return jsonError('واحد والد معتبر نیست', 400)
      }
      
      level = parent.level + 1
    }

    const unit = await db.organizationalUnit.create({
      data: {
        organizationId: session.user.organizationId,
        code: data.code,
        title: data.title,
        parentId: data.parentId || null,
        type: data.type || null,
        description: data.description || null,
        level,
        isActive: true,
      },
      include: {
        parent: { select: { id: true, title: true } },
        _count: { select: { children: true } }
      }
    })

    return NextResponse.json({ success: true, data: unit }, { status: 201 })
  } catch (error: any) {
    if (error.code === 'P2002') {
      return jsonError('کد واحد تکراری است', 409)
    }
    console.error('Error creating organizational unit:', error)
    return jsonError('خطا در ایجاد واحد سازمانی', 500)
  }
}

export async function PUT(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.organizationId) {
      return jsonError('دسترسی غیرمجاز', 401)
    }
    if (!FULL_ACCESS_ROLES.includes(session.user.role as AtlasRole)) {
      return jsonError('دسترسی غیرمجاز', 403)
    }

    const body = await req.json()
    const { id, ...updateData } = body
    
    if (!id) {
      return jsonError('شناسه واحد الزامی است', 400)
    }

    const parsed = organizationalUnitSchema.partial().safeParse(updateData)
    
    if (!parsed.success) {
      return jsonError(parsed.error.issues[0]?.message ?? 'داده نامعتبر', 422)
    }

    // بررسی مالکیت واحد
    const existing = await db.organizationalUnit.findFirst({
      where: {
        id,
        organizationId: session.user.organizationId
      }
    })

    if (!existing) {
      return jsonError('واحد سازمانی یافت نشد', 404)
    }

    const data = parsed.data

    // اگر parentId تغییر کرد، level را دوباره محاسبه کن
    let level = existing.level
    if (data.parentId !== undefined && data.parentId !== existing.parentId) {
      if (data.parentId) {
        // بررسی که والد جدید معتبر است
        const parent = await db.organizationalUnit.findUnique({
          where: { id: data.parentId },
          select: { level: true, organizationId: true }
        })
        
        if (!parent || parent.organizationId !== session.user.organizationId) {
          return jsonError('واحد والد معتبر نیست', 400)
        }
        
        // بررسی که نمی‌تواند زیرمجموعه خودش یا فرزندانش باشد
        if (data.parentId === id) {
          return jsonError('واحد نمی‌تواند والد خودش باشد', 400)
        }
        
        level = parent.level + 1
      } else {
        level = 0
      }
    }

    const unit = await db.organizationalUnit.update({
      where: { id },
      data: {
        ...(data.code && { code: data.code }),
        ...(data.title && { title: data.title }),
        ...(data.parentId !== undefined && { parentId: data.parentId }),
        ...(data.type !== undefined && { type: data.type }),
        ...(data.description !== undefined && { description: data.description }),
        level,
      },
      include: {
        parent: { select: { id: true, title: true } },
        _count: { select: { children: true } }
      }
    })

    return NextResponse.json({ success: true, data: unit })
  } catch (error: any) {
    if (error.code === 'P2002') {
      return jsonError('کد واحد تکراری است', 409)
    }
    console.error('Error updating organizational unit:', error)
    return jsonError('خطا در ویرایش واحد سازمانی', 500)
  }
}
