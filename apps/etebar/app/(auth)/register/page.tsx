"use client"

import { useState, FormEvent } from "react"
import { signIn } from "next-auth/react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { registerSchema, type RegisterInput } from "@/lib/validations/auth"
import { Card, CardContent, CardHeader, CardTitle } from "@atlas/ui"
import { Button } from "@atlas/ui"
import { Input } from "@atlas/ui"
import { Label } from "@atlas/ui"
import { Alert, AlertIcon, AlertDescription } from "@atlas/ui"
import { KeenIcon } from "@atlas/ui"
import { registerAction } from "./actions"

export default function RegisterPage() {
  const router = useRouter()
  const [error, setError] = useState<string>("")
  const [loading, setLoading] = useState(false)

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      employmentType: 'PERMANENT',
    },
  })

  const employmentType = watch('employmentType')

  async function onSubmit(data: RegisterInput) {
    setError("")
    setLoading(true)

    const result = await registerAction(data)

    if (result.error) {
      setError(result.error)
      setLoading(false)
      return
    }

    const signInResult = await signIn("credentials", {
      identifier: data.email,
      password: data.password,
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
        <div className="mb-5 rounded-lg border border-primary/20 bg-primary/5 p-4 text-sm">
          <p className="mb-2">پرسنل سازمان هستید؟ فرم زیر مخصوص فروشگاه‌هاست — از احراز هویت اختصاصی پرسنل استفاده کنید:</p>
          <Link href="/register/personnel/step-1" className="font-medium text-primary hover:underline">
            ثبت‌نام پرسنل با کد پرسنلی و کد ملی ←
          </Link>
        </div>
        {error && (
          <Alert variant="destructive" className="mb-4">
            <AlertIcon>
              <KeenIcon icon="information-2" className="text-base" />
            </AlertIcon>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="name" variant="primary">نام و نام خانوادگی</Label>
            <Input id="name" {...register("name")} type="text" placeholder="علی احمدی" />
            {errors.name && <p className="text-destructive text-xs mt-1">{errors.name.message}</p>}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="email" variant="primary">ایمیل</Label>
            <Input
              id="email" {...register("email")} type="email"
              dir="ltr" placeholder="email@example.com"
              className="text-left"
            />
            {errors.email && <p className="text-destructive text-xs mt-1">{errors.email.message}</p>}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="mobile" variant="primary">شماره موبایل</Label>
            <Input
              id="mobile" {...register("mobile")} type="tel"
              dir="ltr" placeholder="09xxxxxxxxx"
              maxLength={11} className="text-left"
            />
            {errors.mobile && <p className="text-destructive text-xs mt-1">{errors.mobile.message}</p>}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="nationalCode" variant="primary">کد ملی</Label>
            <Input
              id="nationalCode" {...register("nationalCode")}
              dir="ltr" placeholder="کد ملی ۱۰ رقمی"
              maxLength={10} className="text-left"
            />
            {errors.nationalCode && <p className="text-destructive text-xs mt-1">{errors.nationalCode.message}</p>}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="employmentType" variant="primary">نوع استخدام</Label>
            <select
              id="employmentType"
              {...register("employmentType")}
              className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm"
            >
              <option value="PERMANENT">رسمی</option>
              <option value="CONTRACT">قراردادی</option>
              <option value="THIRD_PARTY">ارکان ثالث</option>
            </select>
            {errors.employmentType && <p className="text-destructive text-xs mt-1">{errors.employmentType.message}</p>}
          </div>

          {(employmentType === 'PERMANENT' || employmentType === 'CONTRACT') && (
            <div className="space-y-1.5">
              <Label htmlFor="personnelCode" variant="primary">کد پرسنلی</Label>
              <Input
                id="personnelCode" {...register("personnelCode")}
                dir="ltr" placeholder="کد پرسنلی سازمانی"
                className="text-left"
              />
              {errors.personnelCode && <p className="text-destructive text-xs mt-1">{errors.personnelCode.message}</p>}
              <p className="text-xs text-muted-foreground">برای کارکنان رسمی و قراردادی الزامی است</p>
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="password" variant="primary">رمز عبور</Label>
            <Input
              id="password" {...register("password")} type="password"
              dir="ltr" placeholder="••••••••"
              className="text-left"
            />
            {errors.password && <p className="text-destructive text-xs mt-1">{errors.password.message}</p>}
            <p className="text-xs text-muted-foreground">
              حداقل ۸ کاراکتر، شامل حرف بزرگ، کوچک و عدد
            </p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="confirmPassword" variant="primary">تکرار رمز عبور</Label>
            <Input
              id="confirmPassword" {...register("confirmPassword")} type="password"
              dir="ltr" placeholder="••••••••"
              className="text-left"
            />
            {errors.confirmPassword && <p className="text-destructive text-xs mt-1">{errors.confirmPassword.message}</p>}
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
