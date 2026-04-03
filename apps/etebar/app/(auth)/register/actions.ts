"use server"

import { db } from "@/lib/db"
import { registerSchema } from "@/lib/validations/auth"
import bcrypt from "bcryptjs"

export async function registerAction(formData: FormData) {
  const raw = {
    name: formData.get("name") as string,
    email: formData.get("email") as string,
    phone: (formData.get("phone") as string) || undefined,
    password: formData.get("password") as string,
    confirmPassword: formData.get("confirmPassword") as string,
  }

  const parsed = registerSchema.safeParse(raw)
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message }
  }

  const { name, email, phone, password } = parsed.data

  const existing = await db.user.findFirst({
    where: { OR: [{ email }, ...(phone ? [{ phone }] : [])] },
    select: { email: true, phone: true },
  })

  if (existing) {
    if (existing.email === email) return { error: "این ایمیل قبلاً ثبت شده است" }
    return { error: "این شماره موبایل قبلاً ثبت شده است" }
  }

  const hashedPassword = await bcrypt.hash(password, 12)

  const user = await db.user.create({
    data: {
      name,
      email,
      phone: phone || null,
      password: hashedPassword,
    },
    select: { id: true, email: true },
  })

  return { success: true, userId: user.id }
}
