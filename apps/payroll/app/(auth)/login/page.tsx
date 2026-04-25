// Source: vendor/metronic/metronic-tailwind-react-demos/app/(auth)/layouts/branded.tsx
"use client"

import { useState } from "react"
import { signIn } from "next-auth/react"
import { useRouter } from "next/navigation"
import { Button, Input, Card, Tabs, TabsList, TabsTrigger, TabsContent } from "@atlas/ui"
import { FileText, Shield, UserCircle } from "lucide-react"

export default function LoginPage() {
  const router = useRouter()
  const [activeTab, setActiveTab] = useState<"manager" | "personnel">("personnel")
  
  // Manager login state
  const [managerIdentifier, setManagerIdentifier] = useState("")
  const [managerPassword, setManagerPassword] = useState("")
  const [managerLoading, setManagerLoading] = useState(false)
  const [managerError, setManagerError] = useState("")
  
  // Personnel login state
  const [nationalCode, setNationalCode] = useState("")
  const [personnelLoading, setPersonnelLoading] = useState(false)
  const [personnelError, setPersonnelError] = useState("")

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

  // Personnel login handler (direct with national code only)
  async function handlePersonnelLogin(e: React.FormEvent) {
    e.preventDefault()
    setPersonnelLoading(true)
    setPersonnelError("")

    if (!nationalCode || nationalCode.length !== 10) {
      setPersonnelError("کد ملی باید 10 رقم باشد")
      setPersonnelLoading(false)
      return
    }

    // Direct login with national code (MVP - no OTP)
    const res = await fetch("/api/auth/personnel/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ nationalCode }),
    })

    const data = await res.json()

    if (!res.ok) {
      setPersonnelError(data.error || "خطا در ورود")
      setPersonnelLoading(false)
      return
    }

    router.push("/portal/payslips")
    router.refresh()
  }

  return (
    <>
      <div className="flex flex-col items-center mb-6">
        <div className="size-16 rounded-xl bg-primary flex items-center justify-center mb-4">
          <span className="text-2xl font-bold text-primary-foreground">PH</span>
        </div>
        <h1 className="text-2xl font-bold text-foreground">پارس هونام</h1>
        <p className="text-sm text-muted-foreground mt-1">سامانه فیش حقوقی</p>
        <p className="text-xs text-muted-foreground mt-0.5">شماره ثبت: ۴۶۴۲۵</p>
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
            <form onSubmit={handlePersonnelLogin} className="flex flex-col gap-5">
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
                  نسخه MVP - ورود مستقیم با کد ملی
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
                {personnelLoading ? "در حال ورود..." : "ورود"}
              </Button>
            </form>
          </TabsContent>
        </Tabs>
      </div>
      </Card>
    </>
  )
}
