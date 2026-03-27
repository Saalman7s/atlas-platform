"use client"

import { useState, FormEvent } from "react"
import { signIn } from "next-auth/react"
import { useRouter } from "next/navigation"

export default function LoginPage() {
  const router = useRouter()
  const [error, setError] = useState<string>("")
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError("")
    setLoading(true)

    const fd = new FormData(e.currentTarget)
    const identifier = fd.get("identifier") as string
    const password = fd.get("password") as string

    if (!identifier || !password) {
      setError("ایمیل/موبایل و رمز عبور الزامی است")
      setLoading(false)
      return
    }

    const result = await signIn("credentials", {
      identifier,
      password,
      redirect: false,
    })

    setLoading(false)

    if (result?.error) {
      try {
        const parsed = JSON.parse(result.error)
        setError(parsed.message || "خطا در ورود")
      } catch {
        setError("ایمیل یا رمز عبور اشتباه است")
      }
      return
    }

    router.push("/dashboard")
    router.refresh()
  }

  return (
    <div className="bg-card border border-border rounded-xl p-8 shadow-sm">
      <div className="text-center pb-4">
        <h2 className="text-xl font-bold">ورود به سامانه</h2>
        <p className="text-muted-foreground text-sm mt-1">اطلاعات حساب خود را وارد کنید</p>
      </div>

      {error && (
        <div className="mb-4 p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-sm text-center">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="identifier" className="text-sm font-medium">
            ایمیل یا شماره موبایل
          </label>
          <input
            id="identifier"
            name="identifier"
            type="text"
            autoComplete="username"
            required
            className="border border-border rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/20"
            placeholder="example@email.com"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="password" className="text-sm font-medium">
            رمز عبور
          </label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            className="border border-border rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/20"
            placeholder="••••••••"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="mt-2 w-full bg-primary text-primary-foreground rounded-lg px-4 py-2.5 text-sm font-medium disabled:opacity-60 hover:bg-primary/90 transition-colors"
        >
          {loading ? "در حال ورود..." : "ورود"}
        </button>
      </form>
    </div>
  )
}
