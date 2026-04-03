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
import { registerAction } from "./actions"

export default function RegisterPage() {
  const router = useRouter()
  const [error, setError] = useState<string>("")
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError("")
    setLoading(true)

    const fd = new FormData(e.currentTarget)
    const result = await registerAction(fd)

    if (result.error) {
      setError(result.error)
      setLoading(false)
      return
    }

    const signInResult = await signIn("credentials", {
      identifier: fd.get("email") as string,
      password: fd.get("password") as string,
      redirect: false,
    })

    setLoading(false)

    if (signInResult?.error) {
      router.push("/login")
      return
    }

    router.push("/dashboard")
    router.refresh()
  }

  return (
    <Card className="w-full">
      <CardHeader className="text-center pb-2">
        <CardTitle className="text-xl">ثبت‌نام در سامانه</CardTitle>
        <p className="text-muted-foreground text-sm">اطلاعات خود را وارد کنید</p>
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
            <Label htmlFor="name" variant="primary">نام و نام خانوادگی</Label>
            <Input id="name" name="name" type="text" placeholder="علی احمدی" required />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="email" variant="primary">ایمیل</Label>
            <Input
              id="email" name="email" type="email"
              dir="ltr" placeholder="email@example.com"
              className="text-left" required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="phone" variant="primary">
              شماره موبایل{" "}
              <span className="text-muted-foreground font-normal">(اختیاری)</span>
            </Label>
            <Input
              id="phone" name="phone" type="tel"
              dir="ltr" placeholder="09xxxxxxxxx"
              pattern="^09\d{9}$" className="text-left"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="password" variant="primary">رمز عبور</Label>
            <Input
              id="password" name="password" type="password"
              dir="ltr" placeholder="••••••••"
              className="text-left" required
            />
            <p className="text-xs text-muted-foreground">
              حداقل ۸ کاراکتر، شامل حرف بزرگ، کوچک و عدد
            </p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="confirmPassword" variant="primary">تکرار رمز عبور</Label>
            <Input
              id="confirmPassword" name="confirmPassword" type="password"
              dir="ltr" placeholder="••••••••"
              className="text-left" required
            />
          </div>

          <Button type="submit" variant="primary" className="w-full" disabled={loading}>
            {loading ? "در حال ثبت‌نام..." : "ثبت‌نام"}
          </Button>
        </form>

        <p className="mt-5 text-center text-sm text-muted-foreground">
          قبلاً ثبت‌نام کرده‌اید؟{" "}
          <Link href="/login" className="text-primary hover:underline font-medium">
            وارد شوید
          </Link>
        </p>
      </CardContent>
    </Card>
  )
}
