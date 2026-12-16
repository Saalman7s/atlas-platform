'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Card, CardContent, Button, Input } from '@atlas/ui'
import { ChevronLeft, User, CheckCircle, Loader2, Plus, Trash2, Upload, AlertTriangle } from 'lucide-react'
import { isValidIranianNationalCode } from '@/app/utils/validators'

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

const CLUBS = [
  { id: 'harakat', label: 'مؤسسه تربیتی حرکت' },
  { id: 'javanaha', label: 'ادبستان جوانه‌ها' },
  { id: 'basij_sisters', label: 'بسیج خواهران' },
]

interface ChildDraft { name: string; username: string; unit: string; grade: string }

export default function RegisterLevel2Page() {
  const [step, setStep] = useState(1)
  const [kind, setKind] = useState('personal')
  const [gender, setGender] = useState('male')
  const [gradeLevel, setGradeLevel] = useState('g7')
  const [arkanDepartment, setArkanDepartment] = useState('tarbiyati')
  const [arkanRole, setArkanRole] = useState('teacher')
  const [positionTitle, setPositionTitle] = useState('')
  const [intro, setIntro] = useState('')
  const [joinReason, setJoinReason] = useState('')
  const [eitaaId, setEitaaId] = useState('')
  const [nationalCode, setNationalCode] = useState('')
  const [isForeign, setIsForeign] = useState(false)
  const [foreignCode, setForeignCode] = useState('')
  const [country, setCountry] = useState('')
  const [orgUnit, setOrgUnit] = useState('harekat')
  const [clubs, setClubs] = useState<string[]>([])
  const [teachingGrades, setTeachingGrades] = useState<string[]>([])
  const [children, setChildren] = useState<ChildDraft[]>([])
  const [documentName, setDocumentName] = useState('')
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [status, setStatus] = useState<string | null>(null)
  const [reviewIssues, setReviewIssues] = useState<string[]>([])

  useEffect(() => {
    fetch('/api/auth/register-level2')
      .then((r) => r.json())
      .then((d) => {
        if (d.approvalStatus) setStatus(d.approvalStatus)
        if (d.profileData) {
          const pd = d.profileData
          if (pd.membershipKind) setKind(pd.membershipKind)
          if (pd.gender) setGender(pd.gender)
          if (pd.gradeLevel) setGradeLevel(pd.gradeLevel)
          if (pd.arkanDepartment) setArkanDepartment(pd.arkanDepartment)
          if (pd.arkanRole) setArkanRole(pd.arkanRole)
          if (pd.positionTitle) setPositionTitle(pd.positionTitle)
          if (pd.intro) setIntro(pd.intro)
          if (pd.joinReason) setJoinReason(pd.joinReason)
          if (pd.eitaaId) setEitaaId(pd.eitaaId)
          if (pd.isForeignNational) setIsForeign(true)
          if (pd.foreignNationalCode) setForeignCode(pd.foreignNationalCode)
          if (pd.nationalityCountry) setCountry(pd.nationalityCountry)
          if (pd.orgUnit) setOrgUnit(pd.orgUnit)
          if (Array.isArray(pd.clubs)) setClubs(pd.clubs)
          if (Array.isArray(pd.teachingGrades)) setTeachingGrades(pd.teachingGrades)
          if (Array.isArray(pd.children)) setChildren(pd.children)
          if (pd.documentPath) setDocumentName('بارگذاری شده')
        }
        if (Array.isArray(d.reviewIssues)) setReviewIssues(d.reviewIssues)
      })
      .catch(() => {})
  }, [])

  const toggleClub = (c: string) => setClubs((prev) => (prev.includes(c) ? prev.filter((x) => x !== c) : [...prev, c]))
  const toggleGrade = (g: string) => setTeachingGrades((prev) => (prev.includes(g) ? prev.filter((x) => x !== g) : [...prev, g]))

  const addChild = () => setChildren((prev) => [...prev, { name: '', username: '', unit: 'harekat', grade: 'g1' }])
  const removeChild = (i: number) => setChildren((prev) => prev.filter((_, idx) => idx !== i))
  const updateChild = (i: number, patch: Partial<ChildDraft>) => setChildren((prev) => prev.map((c, idx) => idx === i ? { ...c, ...patch } : c))

  const handleDoc = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    if (f) setDocumentName(f.name)
  }

  const submit = async () => {
    if (!isForeign && !isValidIranianNationalCode(nationalCode)) {
      setError('کد ملی معتبر ۱۰ رقمی وارد کنید.'); return
    }
    if (kind === 'parent' && children.length === 0) {
      setError('حداقل یک فرزند وارد کنید.'); return
    }
    if (!joinReason.trim()) {
      setError('دلیل عضویت الزامی است.'); return
    }
    if (kind === 'arkan' && teachingGrades.length === 0) {
      setError('حداقل یک پایهٔ کلاس انتخاب کنید.'); return
    }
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
          gradeLevel,
          arkanDepartment: kind === 'arkan' ? arkanDepartment : null,
          arkanRole: kind === 'arkan' ? arkanRole : null,
          teachingGrades: kind === 'arkan' ? teachingGrades : [],
          positionTitle: positionTitle || null,
          intro: intro || null,
          joinReason: joinReason || null,
          eitaaId: eitaaId || null,
          nationalCode: isForeign ? '' : nationalCode,
          isForeignNational: isForeign,
          foreignNationalCode: foreignCode || null,
          nationalityCountry: country || null,
          clubs,
          children: kind === 'parent' ? children : [],
          documentPath: documentName || null,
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

  if (status === 'approved') {
    return (
      <div className="space-y-4 p-4 md:p-6" dir="rtl">
        <Card><CardContent className="p-6 text-center space-y-3">
          <CheckCircle className="h-12 w-12 text-emerald-500 mx-auto" />
          <h2 className="text-lg font-bold">اهراز هویت سطح ۲ تأیید شد</h2>
          <p className="text-sm text-muted-foreground">شما اکنون به امکانات سطح ۲ دسترسی دارید.</p>
          <Link href="/dashboard"><Button>بازگشت</Button></Link>
        </CardContent></Card>
      </div>
    )
  }

  if (status === 'rejected') {
    return (
      <div className="space-y-4 p-4 md:p-6" dir="rtl">
        <Card><CardContent className="p-6 text-center space-y-3">
          <AlertTriangle className="h-12 w-12 text-red-500 mx-auto" />
          <h2 className="text-lg font-bold">درخواست رد شد</h2>
          <p className="text-sm text-muted-foreground">لطفاً اطلاعات را اصلاح و دوباره ارسال کنید.</p>
          {reviewIssues.length > 0 && (
            <div className="text-right space-y-1">
              <p className="text-sm font-bold">موارد اصلاح:</p>
              <ul className="text-xs text-red-500 list-disc pr-4">
                {reviewIssues.map((r, i) => <li key={i}>{r}</li>)}
              </ul>
            </div>
          )}
          <Button onClick={() => setStatus(null)}>ویرایش و ارسال مجدد</Button>
        </CardContent></Card>
      </div>
    )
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
          <h2 className="font-bold mt-3">کد ملی / اتباع</h2>
          <div className="flex items-center gap-2">
            <input type="checkbox" checked={isForeign} onChange={(e) => setIsForeign(e.target.checked)} />
            <label className="text-sm">اتباع غیرایرانی</label>
          </div>
          {!isForeign ? (
            <Input value={nationalCode} onChange={(e) => setNationalCode(e.target.value)} placeholder="کد ملی ۱۰ رقمی" />
          ) : (
            <>
              <Input value={foreignCode} onChange={(e) => setForeignCode(e.target.value)} placeholder="کد اتباعی" />
              <Input value={country} onChange={(e) => setCountry(e.target.value)} placeholder="کشور" />
            </>
          )}
          {!isForeign && nationalCode && !isValidIranianNationalCode(nationalCode) && (
            <p className="text-xs text-red-500">کد ملی معتبر نیست.</p>
          )}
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
                {GRADES.map((g) => <option key={g} value={g}>{GRADE_LABEL[g]}</option>)}
              </select>
            </>
          )}
          {kind === 'arkan' && (
            <>
              <select value={arkanDepartment} onChange={(e) => setArkanDepartment(e.target.value)} className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm">
                {ARKAN_DEPARTMENTS.map((d) => <option key={d.id} value={d.id}>{d.label}</option>)}
              </select>
              <select value={arkanRole} onChange={(e) => setArkanRole(e.target.value)} className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm">
                <option value="teacher">معلم</option>
                <option value="coach">مربی</option>
                <option value="ostad">استاد</option>
                <option value="ostadyar">استادیار</option>
                <option value="hamyar">همیار</option>
                <option value="other">سایر</option>
              </select>
              <Input value={positionTitle} onChange={(e) => setPositionTitle(e.target.value)} placeholder="سمت" />
              <h3 className="font-bold mt-2">پایه‌های کلاس</h3>
              <div className="flex flex-wrap gap-2">
                {GRADES.map((g) => (
                  <button key={g} onClick={() => toggleGrade(g)} className={`px-2 py-1 rounded-full border text-xs ${teachingGrades.includes(g) ? 'border-primary bg-primary/10' : 'border-border'}`}>{GRADE_LABEL[g]}</button>
                ))}
              </div>
            </>
          )}
          {kind === 'parent' && (
            <>
              <Input value={intro} onChange={(e) => setIntro(e.target.value)} placeholder="معرفی" />
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold">فرزندان</h3>
                  <Button size="sm" variant="outline" onClick={addChild}><Plus className="h-4 w-4 ml-1" /> افزودن</Button>
                </div>
                {children.map((c, i) => (
                  <div key={i} className="rounded-lg border border-border p-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold">فرزند {i + 1}</span>
                      <button onClick={() => removeChild(i)} className="text-red-500"><Trash2 className="h-4 w-4" /></button>
                    </div>
                    <Input value={c.name} onChange={(e) => updateChild(i, { name: e.target.value })} placeholder="نام فرزند" />
                    <Input value={c.username} onChange={(e) => updateChild(i, { username: e.target.value })} placeholder="نام کاربری فرزند" dir="ltr" className="text-left" />
                    <select value={c.unit} onChange={(e) => updateChild(i, { unit: e.target.value })} className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm">
                      <option value="harekat">مؤسسه تربیتی حرکت</option>
                      <option value="javaneha">ادبستان جوانه‌ها</option>
                    </select>
                    <select value={c.grade} onChange={(e) => updateChild(i, { grade: e.target.value })} className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm">
                      {GRADES.map((g) => <option key={g} value={g}>{GRADE_LABEL[g]}</option>)}
                    </select>
                  </div>
                ))}
              </div>
            </>
          )}
          <Input value={eitaaId} onChange={(e) => setEitaaId(e.target.value)} placeholder="آیدی ایتا" />
          <Input value={joinReason} onChange={(e) => setJoinReason(e.target.value)} placeholder="دلیل عضویت" />
          <h3 className="font-bold mt-2">باشگاه‌ها</h3>
          <div className="flex flex-wrap gap-2">
            {CLUBS.map((c) => (
              <button key={c.id} onClick={() => toggleClub(c.id)} className={`px-3 py-1 rounded-full border text-xs ${clubs.includes(c.id) ? 'border-primary bg-primary/10' : 'border-border'}`}>{c.label}</button>
            ))}
          </div>
          <h3 className="font-bold mt-2">عکس شناسنامه</h3>
          <label className="flex items-center gap-2 cursor-pointer rounded-lg border border-dashed border-border p-3 text-sm">
            <Upload className="h-4 w-4" />
            <span>{documentName || 'انتخاب فایل'}</span>
            <input type="file" accept="image/*" className="hidden" onChange={handleDoc} />
          </label>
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
          {!isForeign && <p className="text-sm text-muted-foreground">کد ملی: {nationalCode}</p>}
          {kind === 'parent' && <p className="text-sm text-muted-foreground">تعداد فرزندان: {children.length}</p>}
          {kind === 'arkan' && teachingGrades.length > 0 && (
            <p className="text-sm text-muted-foreground">پایه‌های کلاس: {teachingGrades.map((g) => GRADE_LABEL[g]).join('، ')}</p>
          )}
          {clubs.length > 0 && <p className="text-sm text-muted-foreground">باشگاه‌ها: {clubs.join('، ')}</p>}
          {documentName && <p className="text-sm text-muted-foreground">عکس شناسنامه: {documentName}</p>}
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