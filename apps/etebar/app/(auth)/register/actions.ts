"use server"

import { db } from "@/lib/db"
import { registerSchema, type RegisterInput } from "@/lib/validations/auth"
import bcrypt from "bcryptjs"

export async function registerAction(data: RegisterInput) {
  const parsed = registerSchema.safeParse(data)
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message }
  }

  const { name, email, mobile, nationalCode, personnelCode, employmentType, password } = parsed.data

  // چک کردن ایمیل تکراری
  const existing = await db.user.findFirst({
    where: { email },
    select: { id: true },
  })

  if (existing) {
    return { error: "این ایمیل قبلاً ثبت شده است" }
  }

  // چک کردن موبایل تکراری
  const existingMobile = await db.personnel.findFirst({
    where: { mobile },
    select: { id: true },
  })

  if (existingMobile) {
    return { error: "این شماره موبایل قبلاً ثبت شده است" }
  }

  // چک کردن کد ملی تکراری
  const existingNationalCode = await db.personnel.findFirst({
    where: { nationalCode },
    select: { id: true },
  })

  if (existingNationalCode) {
    return { error: "این کد ملی قبلاً ثبت شده است" }
  }

  // چک کردن کد پرسنلی تکراری (اگر وارد شده)
  if (personnelCode) {
    const existingPersonnelCode = await db.personnel.findFirst({
      where: { personnelCode },
      select: { id: true },
    })

    if (existingPersonnelCode) {
      return { error: "این کد پرسنلی قبلاً ثبت شده است" }
    }
  }

  const hashedPassword = await bcrypt.hash(password, 12)

  // ایجاد کاربر و پرسنل در یک تراکنش
  const result = await db.$transaction(async (tx) => {
    // ایجاد کاربر
    const user = await tx.user.create({
      data: {
        name,
        email,
        phone: mobile,
        password: hashedPassword,
      },
    })

    // گرفتن سازمان پیش‌فرض (اولین سازمان)
    const organization = await tx.organization.findFirst({
      select: { id: true },
    })

    if (!organization) {
      throw new Error("سازمانی یافت نشد")
    }

    // ایجاد پرسنل
    const [firstName, ...lastNameParts] = name.split(' ')
    const lastName = lastNameParts.join(' ') || firstName

    await tx.personnel.create({
      data: {
        userId: user.id,
        organizationId: organization.id,
        personnelCode: personnelCode || '',
        nationalCode,
        firstName,
        lastName,
        mobile,
        employmentType,
        status: 'ACTIVE',
      },
    })

    return { id: user.id, email: user.email }
  })

  return { success: true, userId: result.id }
}
