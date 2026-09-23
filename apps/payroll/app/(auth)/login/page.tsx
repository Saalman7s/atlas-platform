// Source: vendor/metronic/metronic-tailwind-react-demos/app/(auth)/layouts/branded.tsx
"use client"

import { useState } from "react"
import { signIn } from "next-auth/react"
import { useRouter } from "next/navigation"
import { Button, Input, Card, Tabs, TabsList, TabsTrigger, TabsContent, InputOTP, InputOTPGroup, InputOTPSlot } from "@atlas/ui"
import { Shield, UserCircle } from "lucide-react"
import { branding } from "@/config/branding"

type PersonnelStep = "national-code" | "register-mobile" | "otp"

export default function LoginPage() {
  const router = useRouter()
  const [activeTab, setActiveTab] = useState<"manager" | "personnel">("personnel")
  
  // Manager login state
  const [managerIdentifier, setManagerIdentifier] = useState("")
  const [managerPassword, setManagerPassword] = useState("")
  const [managerLoading, setManagerLoading] = useState(false)
  const [managerError, setManagerError] = useState("")
  
  // Personnel login state
  const [personnelStep, setPersonnelStep] = useState<PersonnelStep>("national-code")
  const [nationalCode, setNationalCode] = useState("")
  const [personnelCode, setPersonnelCode] = useState("")
  const [mobile, setMobile] = useState("")
  const [otpCode, setOtpCode] = useState("")
  const [personnelLoading, setPersonnelLoading] = useState(false)
  const [personnelError, setPersonnelError] = useState("")
  const [personnelId, setPersonnelId] = useState("")

  // Manager login handler
  async function handleManagerLogin(e: React.FormEvent) {
    e.preventDefault()
    setManagerError("")
    setManagerLoading(true)

    if (!managerIdentifier || !managerPassword) {
      setManagerError("نام کاربری و رمز عبور الزامی است")
      setManagerLoading(false)
      return
    }

    const result = await signIn("password", {
      identifier: managerIdentifier,
      password: managerPassword,
      redirect: false,
    })

    setManagerLoading(false)

    if (result?.error) {
      try {
        const parsed = JSON.parse(result.error)
        setManagerError(parsed.message || "خطا در ورود")
      } catch {
        setManagerError("نام کاربری یا رمز عبور اشتباه است")
      }
      return
    }

    router.push("/dashboard")
    router.refresh()
  }

  // Personnel: Step 1 - Send OTP
  async function handleSendOTP(e: React.FormEvent) {
    e.preventDefault()
    setPersonnelLoading(true)
    setPersonnelError("")

    if (!nationalCode || nationalCode.length !== 10) {
      setPersonnelError("کد ملی باید 10 رقم باشد")
      setPersonnelLoading(false)
      return
    }

    const res = await fetch("/api/auth/otp/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ nationalCode }),
    })

    const data = await res.json()
    setPersonnelLoading(false)

    if (!res.ok) {
      // Check if mobile is not registered
      if (data.code === "MOBILE_NOT_REGISTERED") {
        setPersonnelId(data.personnelId)
        setPersonnelStep("register-mobile")
        return
      }
      setPersonnelError(data.error || "خطا در ارسال کد تأیید")
      return
    }

    // OTP sent successfully
    setPersonnelStep("otp")
  }

  // Personnel: Step 2 - Register Mobile
  async function handleRegisterMobile(e: React.FormEvent) {
    e.preventDefault()
    setPersonnelLoading(true)
    setPersonnelError("")

    if (!personnelCode) {
      setPersonnelError("کد پرسنلی الزامی است")
      setPersonnelLoading(false)
      return
    }

    if (!mobile || !/^09\d{9}$/.test(mobile)) {
      setPersonnelError("شماره موبایل باید 11 رقم و با 09 شروع شود")
      setPersonnelLoading(false)
      return
    }

    const res = await fetch("/api/auth/personnel/register-mobile", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ nationalCode, personnelCode, mobile }),
    })

    const data = await res.json()
    setPersonnelLoading(false)

    if (!res.ok) {
      setPersonnelError(data.error || "خطا در ثبت شماره موبایل")
      return
    }

    // Mobile registered, now send OTP
    setPersonnelLoading(true)
    const otpRes = await fetch("/api/auth/otp/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ nationalCode }),
    })

    const otpData = await otpRes.json()
    setPersonnelLoading(false)

    if (!otpRes.ok) {
      setPersonnelError(otpData.error || "خطا در ارسال کد تأیید")
      return
    }

    setPersonnelStep("otp")
  }

  // Personnel: Step 3 - Verify OTP
  async function handleVerifyOTP(e: React.FormEvent) {
    e.preventDefault()
    setPersonnelLoading(true)
    setPersonnelError("")

    if (!otpCode || otpCode.length !== 6) {
      setPersonnelError("کد تأیید باید 6 رقم باشد")
      setPersonnelLoading(false)
      return
    }

    const res = await fetch("/api/auth/otp/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ nationalCode, code: otpCode }),
    })

    const data = await res.json()
    setPersonnelLoading(false)

    if (!res.ok) {
      setPersonnelError(data.error || "کد تأیید نامعتبر است")
      return
    }

    // Login successful
    router.push("/portal/payslips")
    router.refresh()
  }

  // Back to national code step
  function handleBackToNationalCode() {
    setPersonnelStep("national-code")
    setPersonnelCode("")
    setMobile("")
    setOtpCode("")
    setPersonnelError("")
  }

  return (
    <>
      <div className="flex flex-col items-center mb-6">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={branding.logo}
          className="h-16 w-auto max-w-none mb-4"
          alt={branding.name}
        />
        <h1 className="text-2xl font-bold text-foreground">{branding.name}</h1>
        <p className="text-sm text-muted-foreground mt-1">{branding.tagline}</p>
        <p className="text-xs text-muted-foreground mt-0.5">
          شماره ثبت: {branding.registrationNumber}
        </p>
      </div>

      <Card className="w-full">
      <div className="flex flex-col gap-5 p-6">
        {/* Header */}
        <div className="text-center mb-4 text-sm text-muted-foreground">
          مدیران با نام کاربری، پرسنل با کد ملی
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as "manager" | "personnel")}>
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="manager">
              <Shield className="size-4 me-1.5" />
              مدیران
            </TabsTrigger>
            <TabsTrigger value="personnel">
              <UserCircle className="size-4 me-1.5" />
              پرسنل
            </TabsTrigger>
          </TabsList>

          {/* Manager Tab */}
          <TabsContent value="manager" className="mt-5">
            <form onSubmit={handleManagerLogin} className="flex flex-col gap-5">
              <div className="flex flex-col gap-1">
                <label className="form-label font-normal text-mono">
                  نام کاربری یا ایمیل
                </label>
                <Input
                  type="text"
                  placeholder="admin@example.com"
                  value={managerIdentifier}
                  onChange={(e) => setManagerIdentifier(e.target.value)}
                  disabled={managerLoading}
                  autoComplete="username"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="form-label font-normal text-mono">
                  رمز عبور
                </label>
                <Input
                  type="password"
                  placeholder="••••••••"
                  value={managerPassword}
                  onChange={(e) => setManagerPassword(e.target.value)}
                  disabled={managerLoading}
                  autoComplete="current-password"
                />
              </div>

              {managerError && (
                <div className="text-sm text-destructive bg-destructive/10 px-3 py-2 rounded-lg">
                  {managerError}
                </div>
              )}

              <Button
                type="submit"
                variant="primary"
                className="w-full justify-center"
                disabled={managerLoading || !managerIdentifier || !managerPassword}
              >
                {managerLoading ? "در حال ورود..." : "ورود"}
              </Button>
            </form>
          </TabsContent>

          {/* Personnel Tab */}
          <TabsContent value="personnel" className="mt-5">
            {/* Step 1: National Code */}
            {personnelStep === "national-code" && (
              <form onSubmit={handleSendOTP} className="flex flex-col gap-5">
                <div className="flex flex-col gap-1">
                  <label className="form-label font-normal text-mono">
                    کد ملی
                  </label>
                  <Input
                    type="text"
                    placeholder="کد ملی 10 رقمی"
                    value={nationalCode}
                    onChange={(e) => setNationalCode(e.target.value.replace(/\D/g, ""))}
                    disabled={personnelLoading}
                    maxLength={10}
                    className="text-left"
                    dir="ltr"
                  />
                  <div className="text-xs text-muted-foreground mt-1">
                    کد تأیید به شماره موبایل شما ارسال می‌شود
                  </div>
                </div>

                {personnelError && (
                  <div className="text-sm text-destructive bg-destructive/10 px-3 py-2 rounded-lg">
                    {personnelError}
                  </div>
                )}

                <Button
                  type="submit"
                  variant="primary"
                  className="w-full justify-center"
                  disabled={personnelLoading || nationalCode.length !== 10}
                >
                  {personnelLoading ? "در حال ارسال..." : "ارسال کد تأیید"}
                </Button>
              </form>
            )}

            {/* Step 2: Register Mobile */}
            {personnelStep === "register-mobile" && (
              <form onSubmit={handleRegisterMobile} className="flex flex-col gap-5">
                <div className="bg-info/10 text-info text-sm px-3 py-2 rounded-lg">
                  شماره موبایل شما ثبت نشده است. لطفاً اطلاعات زیر را تکمیل کنید.
                </div>

                <div className="flex flex-col gap-1">
                  <label className="form-label font-normal text-mono">
                    کد پرسنلی
                  </label>
                  <Input
                    type="text"
                    placeholder="کد پرسنلی خود را وارد کنید"
                    value={personnelCode}
                    onChange={(e) => setPersonnelCode(e.target.value)}
                    disabled={personnelLoading}
                  />
                  <div className="text-xs text-muted-foreground mt-1">
                    برای احراز هویت، کد پرسنلی خود را وارد کنید
                  </div>
                </div>

                <div className="flex flex-col gap-1">
                  <label className="form-label font-normal text-mono">
                    شماره موبایل
                  </label>
                  <Input
                    type="text"
                    placeholder="09xxxxxxxxx"
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value.replace(/\D/g, ""))}
                    disabled={personnelLoading}
                    maxLength={11}
                    className="text-left"
                    dir="ltr"
                  />
                  <div className="text-xs text-muted-foreground mt-1">
                    کد تأیید به این شماره ارسال می‌شود
                  </div>
                </div>

                {personnelError && (
                  <div className="text-sm text-destructive bg-destructive/10 px-3 py-2 rounded-lg">
                    {personnelError}
                  </div>
                )}

                <div className="flex gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    className="flex-1 justify-center"
                    onClick={handleBackToNationalCode}
                    disabled={personnelLoading}
                  >
                    بازگشت
                  </Button>
                  <Button
                    type="submit"
                    variant="primary"
                    className="flex-1 justify-center"
                    disabled={personnelLoading || !personnelCode || mobile.length !== 11}
                  >
                    {personnelLoading ? "در حال ثبت..." : "ثبت و ارسال کد"}
                  </Button>
                </div>
              </form>
            )}

            {/* Step 3: OTP Verification */}
            {personnelStep === "otp" && (
              <form onSubmit={handleVerifyOTP} className="flex flex-col gap-5">
                <div className="bg-success/10 text-success text-sm px-3 py-2 rounded-lg">
                  کد تأیید به شماره موبایل شما ارسال شد
                </div>

                <div className="flex flex-col items-center gap-1">
                  <label className="form-label font-normal text-mono self-start">
                    کد تأیید
                  </label>
                  <div dir="ltr">
                    <InputOTP
                      maxLength={6}
                      value={otpCode}
                      onChange={(v) => setOtpCode(v.replace(/\D/g, ""))}
                      autoFocus
                      disabled={personnelLoading}
                    >
                      <InputOTPGroup>
                        <InputOTPSlot index={0} />
                        <InputOTPSlot index={1} />
                        <InputOTPSlot index={2} />
                        <InputOTPSlot index={3} />
                        <InputOTPSlot index={4} />
                        <InputOTPSlot index={5} />
                      </InputOTPGroup>
                    </InputOTP>
                  </div>
                  <div className="text-xs text-muted-foreground mt-1">
                    کد تأیید به مدت 5 دقیقه معتبر است
                  </div>
                </div>

                {personnelError && (
                  <div className="text-sm text-destructive bg-destructive/10 px-3 py-2 rounded-lg">
                    {personnelError}
                  </div>
                )}

                <div className="flex gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    className="flex-1 justify-center"
                    onClick={handleBackToNationalCode}
                    disabled={personnelLoading}
                  >
                    بازگشت
                  </Button>
                  <Button
                    type="submit"
                    variant="primary"
                    className="flex-1 justify-center"
                    disabled={personnelLoading || otpCode.length !== 6}
                  >
                    {personnelLoading ? "در حال بررسی..." : "ورود"}
                  </Button>
                </div>
              </form>
            )}
          </TabsContent>
        </Tabs>
      </div>
      </Card>
    </>
  )
}
