"use client"

import { useState, FormEvent } from "react"
import { signIn } from "next-auth/react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Alert, AlertIcon, AlertDescription } from "@/components/ui/alert"
import { KeenIcon } from "@/components/ui/keenicons"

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
    <Card className="w-full">
      <CardHeader className="text-center pb-2">
        <CardTitle className="text-xl">ورود به سامانه</CardTitle>
        <p className="text-muted-foreground text-sm">اطلاعات حساب خود را وارد کنید</p>
      </CardHeader>
      <CardContent>
        {error && (
          <Alert variant="destructive" className="mb-4">
            <AlertIcon>
              <KeenIcon icon="information-2" className="text-base" />
            </AlertIcon>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="identifier" variant="primary">ایمیل یا شماره موبایل</Label>
            <Input
              id="identifier"
              name="identifier"
              type="text"
              dir="ltr"
              placeholder="email@example.com یا 09xxxxxxxxx"
              className="text-left"
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="password" variant="primary">رمز عبور</Label>
            <Input
              id="password"
              name="password"
              type="password"
              dir="ltr"
              placeholder="••••••••"
              className="text-left"
              required
            />
          </div>

          <div className="flex items-center gap-2 justify-end">
            <label htmlFor="remember" className="text-sm text-muted-foreground cursor-pointer">
              مرا به خاطر بسپار
            </label>
            <input
              id="remember"
              name="remember"
              type="checkbox"
              className="w-4 h-4 accent-primary"
            />
          </div>

          <Button
            type="submit"
            variant="primary"
            className="w-full"
            disabled={loading}
          >
            {loading ? "در حال ورود..." : "ورود به سامانه"}
          </Button>
        </form>

        <p className="mt-5 text-center text-sm text-muted-foreground">
          حساب کاربری ندارید؟{" "}
          <Link href="/register" className="text-primary hover:underline font-medium">
            ثبت‌نام کنید
          </Link>
        </p>
      </CardContent>
    </Card>
  )
}
