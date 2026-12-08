'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Card, CardContent, Button, Input } from '@atlas/ui'
import { ChevronLeft, User, CheckCircle, Loader2 } from 'lucide-react'

const MEMBERSHIP_KINDS = [
  { id: 'trainee', label: 'متربی' },
  { id: 'parent', label: 'والدین' },
  { id: 'arkan', label: 'ارکان' },
  { id: 'basij', label: 'بسیج' },
  { id: 'prayer', label: 'نمازگزار' },
  { id: 'personal', label: 'کاربر شخصی' },
]

const ARKAN_DEPARTMENTS = [
  { id: 'tarbiyati', label: 'تربیتی' },
  { id: 'operations', label: 'عملیات (ورزشی – نظامی)' },
  { id: 'economic', label: 'اقتصادی' },
  { id: 'trustees', label: 'هیئت امنا' },
  { id: 'appGuide', label: 'راهبر اپ' },
  { id: 'other', label: 'سایر' },
]

const GRADES = ['g1','g2','g3','g4','g5','g6','g7','g8','g9','g10','g11','g12']
const GRADE_LABEL: Record<string,string> = { g1:'پایه اول',g2:'پایه دوم',g3:'پایه سوم',g4:'پایه چهارم',g5:'پایه پنجم',g6:'پایه ششم',g7:'پایه هفتم',g8:'پایه هشتم',g9:'پایه نهم',g10:'پایه دهم',g11:'پایه یازدهم',g12:'پایه دوازدهم' }

export default function RegisterLevel2Page() {
  const [step, setStep] = useState(1)
  const [kind, setKind] = useState('personal')
  const [gender, setGender] = useState('male')
  const [gradeLevel, setGradeLevel] = useState('')
  const [arkanDepartment, setArkanDepartment] = useState('tarbiyati')
  const [arkanRole, setArkanRole] = useState('teacher')
  const [positionTitle, setPositionTitle] = useState('')
  const [intro, setIntro] = useState('')
  const [joinReason, setJoinReason] = useState('')
  const [eitaaId, setEitaaId] = useState('')
  const [isForeign, setIsForeign] = useState(false)
  const [foreignCode, setForeignCode] = useState('')
  const [country, setCountry] = useState('')
  const [orgUnit, setOrgUnit] = useState('harekat')
  const [clubs, setClubs] = useState<string[]>([])
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const toggleClub = (c: string) => {
    setClubs((prev) => (prev.includes(c) ? prev.filter((x) => x !== c) : [...prev, c]))
  }

  const submit = async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/auth/register-level2', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          membershipKind: kind,
          gender,
          orgUnit,
          gradeLevel: gradeLevel || null,
          arkanDepartment: kind === 'arkan' ? arkanDepartment : null,
          arkanRole: kind === 'arkan' ? arkanRole : null,
          positionTitle: positionTitle || null,
          intro: intro || null,
          joinReason: joinReason || null,
          eitaaId: eitaaId || null,
          isForeignNational: isForeign,
          foreignNationalCode: foreignCode || null,
          nationalityCountry: country || null,
          clubs,
        }),
      })
      const d = await res.json()
      if (!res.ok) throw new Error(d.error ?? 'خطا')
      setDone(true)
    } catch (e: any) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  if (done) {
    return (
      <div className="space-y-4 p-4 md:p-6" dir="rtl">
        <Card><CardContent className="p-6 text-center space-y-3">
          <CheckCircle className="h-12 w-12 text-emerald-500 mx-auto" />
          <h2 className="text-lg font-bold">ثبت‌نام سطح ۲ ارسال شد</h2>
          <p className="text-sm text-muted-foreground">درخواست شما برای بررسی به مدیر ارسال شد. پس از تأیید می‌توانید از امکانات استفاده کنید.</p>
          <Link href="/dashboard"><Button>بازگشت</Button></Link>
        </CardContent></Card>
      </div>
    )
  }

  return (
    <div className="space-y-4 p-4 md:p-6" dir="rtl">
      <div className="flex items-center gap-3">
        <Link href="/dashboard" className="text-muted-foreground"><ChevronLeft className="h-5 w-5" /></Link>
        <h1 className="text-xl font-black">ثبت‌نام سطح ۲</h1>
        <User className="h-5 w-5 text-primary" />
      </div>

      <div className="flex gap-2 mb-4">
        {[1,2,3].map((s) => (
          <div key={s} className={`h-1 flex-1 rounded-full ${step >= s ? 'bg-primary' : 'bg-muted'}`} />
        ))}
      </div>

      {step === 1 && (
        <Card><CardContent className="p-4 space-y-3">
          <h2 className="font-bold">نوع عضویت</h2>
          <div className="grid grid-cols-2 gap-2">
            {MEMBERSHIP_KINDS.map((k) => (
              <button key={k.id} onClick={() => setKind(k.id)} className={`p-3 rounded-lg border text-sm ${kind === k.id ? 'border-primary bg-primary/10' : 'border-border'}`}>{k.label}</button>
            ))}
          </div>
          <h2 className="font-bold mt-3">جنسیت</h2>
          <div className="flex gap-2">
            <button onClick={() => setGender('male')} className={`flex-1 p-2 rounded-lg border text-sm ${gender === 'male' ? 'border-primary bg-primary/10' : 'border-border'}`}>آقا</button>
            <button onClick={() => setGender('female')} className={`flex-1 p-2 rounded-lg border text-sm ${gender === 'female' ? 'border-primary bg-primary/10' : 'border-border'}`}>خانم</button>
          </div>
          <div className="flex justify-end pt-2">
            <Button onClick={() => setStep(2)}>ادامه</Button>
          </div>
        </CardContent></Card>
      )}

      {step === 2 && (
        <Card><CardContent className="p-4 space-y-3">
          <h2 className="font-bold">جزئیات</h2>
          {kind === 'trainee' && (
            <>
              <select value={orgUnit} onChange={(e) => setOrgUnit(e.target.value)} className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm">
                <option value="harekat">مؤسسه تربیتی حرکت</option>
                <option value="javaneha">ادبستان جوانه‌ها</option>
              </select>
              <select value={gradeLevel} onChange={(e) => setGradeLevel(e.target.value)} className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm">
                <option value="">پایه تحصیلی</option>
                {GRADES.map((g) => <option key={g} value={g}>{GRADE_LABEL[g]}</option>)}
              </select>
            </>
          )}
          {kind === 'arkan' && (
            <>
              <select value={arkanDepartment} onChange={(e) => setArkanDepartment(e.target.value)} className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm">
                {ARKAN_DEPARTMENTS.map((d) => <option key={d.id} value={d.id}>{d.label}</option>)}
              </select>
              <Input value={positionTitle} onChange={(e) => setPositionTitle(e.target.value)} placeholder="سمت" />
            </>
          )}
          {kind === 'parent' && (
            <Input value={intro} onChange={(e) => setIntro(e.target.value)} placeholder="معرفی" />
          )}
          <Input value={eitaaId} onChange={(e) => setEitaaId(e.target.value)} placeholder="آیدی ایتا" />
          <Input value={joinReason} onChange={(e) => setJoinReason(e.target.value)} placeholder="دلیل عضویت" />
          <div className="flex items-center gap-2">
            <input type="checkbox" checked={isForeign} onChange={(e) => setIsForeign(e.target.checked)} />
            <label className="text-sm">اتباع غیرایرانی</label>
          </div>
          {isForeign && (
            <>
              <Input value={foreignCode} onChange={(e) => setForeignCode(e.target.value)} placeholder="کد اتباعی" />
              <Input value={country} onChange={(e) => setCountry(e.target.value)} placeholder="کشور" />
            </>
          )}
          <h3 className="font-bold mt-2">باشگاه‌ها</h3>
          <div className="flex flex-wrap gap-2">
            {['harakat','javanaha','basij_sisters'].map((c) => (
              <button key={c} onClick={() => toggleClub(c)} className={`px-3 py-1 rounded-full border text-xs ${clubs.includes(c) ? 'border-primary bg-primary/10' : 'border-border'}`}>{c}</button>
            ))}
          </div>
          <div className="flex justify-between pt-2">
            <Button variant="outline" onClick={() => setStep(1)}>قبلی</Button>
            <Button onClick={() => setStep(3)}>ادامه</Button>
          </div>
        </CardContent></Card>
      )}

      {step === 3 && (
        <Card><CardContent className="p-4 space-y-3">
          <h2 className="font-bold">تأیید و ارسال</h2>
          <p className="text-sm text-muted-foreground">نوع عضویت: {MEMBERSHIP_KINDS.find((k) => k.id === kind)?.label}</p>
          <p className="text-sm text-muted-foreground">جنسیت: {gender === 'male' ? 'آقا' : 'خانم'}</p>
          {error && <p className="text-sm text-red-500">{error}</p>}
          <div className="flex justify-between pt-2">
            <Button variant="outline" onClick={() => setStep(2)}>قبلی</Button>
            <Button onClick={submit} disabled={loading}>
              {loading && <Loader2 className="h-4 w-4 ml-1 animate-spin" />} ارسال
            </Button>
          </div>
        </CardContent></Card>
      )}
    </div>
  )
}
