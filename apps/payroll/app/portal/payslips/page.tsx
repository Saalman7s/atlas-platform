'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'

const MONTHS = ['', 'فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور', 'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند']

export default function MyPayslipsPage() {
  const [payslips, setPayslips] = useState<any[]>([])
  const [year, setYear] = useState(new Date().getFullYear())
  const [loading, setLoading] = useState(true)
  const [notAuth, setNotAuth] = useState(false)
  const router = useRouter()

  useEffect(() => {
    setLoading(true)
    fetch(`/api/portal/my-payslips?year=${year}`)
      .then(r => { if (r.status === 401) { setNotAuth(true); return null } return r.json() })
      .then(d => { if (d) setPayslips(d.data || []); setLoading(false) })
  }, [year])

  if (notAuth) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <p className="mb-4">لطفاً ابتدا وارد شوید</p>
          <a href="/portal/login" className="btn btn-primary">ورود</a>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-lg mx-auto py-8 px-4">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-xl font-bold">فیش‌های حقوقی من</h1>
        <select
          className="select select-bordered select-sm"
          value={year}
          onChange={e => setYear(Number(e.target.value))}
        >
          {[2024, 2025, 2026].map(y => <option key={y} value={y}>{y}</option>)}
        </select>
      </div>
      {loading ? (
        <div className="text-center py-10">در حال بارگذاری...</div>
      ) : payslips.length === 0 ? (
        <div className="text-center py-10 text-muted-foreground">فیشی برای این سال ثبت نشده است</div>
      ) : (
        <div className="flex flex-col gap-3">
          {payslips.map(p => (
            <div key={p.id} className="card p-4 flex justify-between items-center">
              <div>
                <div className="font-medium">{MONTHS[p.month]} {p.year}</div>
                <div className="text-xs text-muted-foreground">{p.fileType.toUpperCase()}</div>
              </div>
              <a href={`/api/portal/payslip/${p.id}/download`} className="btn btn-sm btn-outline">
                دانلود
              </a>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
