import { NextRequest, NextResponse } from "next/server"
import { db } from "@/lib/db"
import { registerSchema } from "@/lib/validations/auth"
import bcrypt from "bcryptjs"

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const parsed = registerSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0].message },
        { status: 400 }
      )
    }

    const { name, email, phone, password } = parsed.data

    const existing = await db.user.findFirst({
      where: { OR: [{ email }, ...(phone ? [{ phone }] : [])] },
      select: { email: true, phone: true },
    })

    if (existing) {
      const msg = existing.email === email
        ? "این ایمیل قبلاً ثبت شده است"
        : "این شماره موبایل قبلاً ثبت شده است"
      return NextResponse.json({ error: msg }, { status: 409 })
    }

    const hashedPassword = await bcrypt.hash(password, 12)
    const user = await db.user.create({
      data: { name, email, phone: phone || null, password: hashedPassword },
      select: { id: true, name: true, email: true },
    })

    return NextResponse.json({ success: true, user }, { status: 201 })
  } catch {
    return NextResponse.json({ error: "خطای سرور" }, { status: 500 })
  }
}
