"use client"

import { useSearchParams } from "next/navigation"
import Link from "next/link"
import { Suspense } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Alert, AlertIcon, AlertDescription } from "@/components/ui/alert"
import { KeenIcon } from "@/components/ui/keenicons"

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
    <Card className="w-full">
      <CardHeader className="text-center pb-2">
        <CardTitle className="text-xl">خطا در احراز هویت</CardTitle>
      </CardHeader>
      <CardContent>
        <Alert variant="destructive" className="mb-6">
          <AlertIcon>
            <KeenIcon icon="information-2" className="text-base" />
          </AlertIcon>
          <AlertDescription>{message}</AlertDescription>
        </Alert>
        <Button variant="primary" className="w-full" asChild>
          <Link href="/login">بازگشت به صفحه ورود</Link>
        </Button>
      </CardContent>
    </Card>
  )
}

export default function ErrorPage() {
  return (
    <Suspense
      fallback={
        <Card className="w-full p-8 text-center text-muted-foreground">
          در حال بارگذاری...
        </Card>
      }
    >
      <ErrorContent />
    </Suspense>
  )
}
