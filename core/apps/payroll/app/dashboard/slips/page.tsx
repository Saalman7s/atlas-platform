'use client'
import { useEffect, useState, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'

function SlipsList() {
  const [payslips, setPayslips] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const searchParams = useSearchParams()
  const personnelId = searchParams.get('personnelId')
  const year = searchParams.get('year')
  const month = searchParams.get('month')

  useEffect(() => {
    const q = new URLSearchParams({
      ...(personnelId && { personnelId }),
      ...(year && { year }),
      ...(month && { month }),
    }).toString()
    fetch(`/api/payslips?${q}`)
      .then(r => r.json())
      .then(d => { setPayslips(d.data || []); setLoading(false) })
  }, [personnelId, year, month])

  return (
    <div className="container-fluid py-5">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-bold">فیش‌های حقوقی</h2>
        <a href="/dashboard/slips/upload" className="btn btn-primary btn-sm">+ آپلود فیش</a>
      </div>
      {loading ? <div>در حال بارگذاری...</div> : (
        <div className="card">
          <table className="table">
            <thead>
              <tr><th>پرسنل</th><th>ماه</th><th>سال</th><th>نوع فایل</th><th>نوع آپلود</th><th>وضعیت</th></tr>
            </thead>
            <tbody>
              {payslips.map(p => (
                <tr key={p.id}>
                  <td>{p.personnel?.firstName} {p.personnel?.lastName}</td>
                  <td>{p.month}</td>
                  <td>{p.year}</td>
                  <td className="uppercase">{p.fileType}</td>
                  <td>{p.uploadType === 'single' ? 'تکی' : 'دسته‌ای'}</td>
                  <td>
                    <span className={`badge badge-${p.status === 'success' ? 'success' : 'destructive'}`}>
                      {p.status === 'success' ? 'موفق' : 'ناموفق'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

export default function SlipsPage() {
  return (
    <Suspense fallback={<div className="p-6">در حال بارگذاری...</div>}>
      <SlipsList />
    </Suspense>
  )
}
