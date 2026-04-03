"use server"

import { signIn } from "next-auth/react"
import { loginSchema } from "@/lib/validations/auth"
import { redirect } from "next/navigation"

export async function loginAction(formData: FormData) {
  const raw = {
    identifier: formData.get("identifier") as string,
    password: formData.get("password") as string,
  }

  const parsed = loginSchema.safeParse(raw)
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message }
  }

  return { identifier: parsed.data.identifier, password: parsed.data.password }
}
