"use client"

import { useSearchParams } from "next/navigation"
import Link from "next/link"
import { Suspense } from "react"
import { Button } from "@atlas/ui"
import { Alert, AlertIcon, AlertDescription } from "@atlas/ui"
import { KeenIcon } from "@atlas/ui"

const ERROR_MESSAGES: Record<string, string> = {
  CredentialsSignin: "ایمیل یا رمز عبور اشتباه است",
  AccessDenied: "دسترسی شما محدود شده است",
  SessionRequired: "برای ادامه باید وارد شوید",
  Default: "خطایی رخ داده است. لطفاً دوباره تلاش کنید",
}

function ErrorContent() {
  const params = useSearchParams()
  const errorCode = params.get("error") ?? "Default"
  const message = ERROR_MESSAGES[errorCode] ?? ERROR_MESSAGES.Default

  return (
    <div className="block w-full space-y-5">
      <div className="space-y-1.5 pb-3">
        <h1 className="text-2xl font-semibold tracking-tight text-center">خطا در احراز هویت</h1>
      </div>
      <Alert variant="destructive" className="mb-6">
        <AlertIcon>
          <KeenIcon icon="information-2" className="text-base" />
        </AlertIcon>
        <AlertDescription>{message}</AlertDescription>
      </Alert>
      <Button variant="primary" className="w-full" asChild>
        <Link href="/login">بازگشت به صفحه ورود</Link>
      </Button>
    </div>
  )
}

export default function ErrorPage() {
  return (
    <Suspense
      fallback={
        <div className="w-full p-8 text-center text-muted-foreground">
          در حال بارگذاری...
        </div>
      }
    >
      <ErrorContent />
    </Suspense>
  )
}
