'use client'
import { useEffect, useState, Suspense } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'

function PersonnelList() {
  const [personnel, setPersonnel] = useState<any[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const searchParams = useSearchParams()
  const router = useRouter()
  const search = searchParams.get('search') || ''

  useEffect(() => {
    const q = new URLSearchParams({ ...(search && { search }) }).toString()
    fetch(`/api/payroll-personnel?${q}`)
      .then(r => r.json())
      .then(d => { setPersonnel(d.data || []); setTotal(d.pagination?.total || 0); setLoading(false) })
  }, [search])

  return (
    <div className="container-fluid py-5">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-bold">پرسنل ({total})</h2>
        <a href="/dashboard/personnel/new" className="btn btn-primary btn-sm">+ پرسنل جدید</a>
      </div>
      <div className="card mb-4 p-4">
        <input
          className="input input-bordered w-full max-w-sm"
          placeholder="جستجو (نام، کد ملی، کد پرسنلی)"
          defaultValue={search}
          onChange={e => {
            const v = e.target.value
            const p = new URLSearchParams(searchParams.toString())
            if (v) p.set('search', v); else p.delete('search')
            router.replace(`?${p}`)
          }}
        />
      </div>
      {loading ? <div>در حال بارگذاری...</div> : (
        <div className="card">
          <table className="table">
            <thead>
              <tr>
                <th>نام</th><th>کد ملی</th><th>موبایل</th><th>پیمان</th><th>وضعیت</th><th>فیش‌ها</th>
              </tr>
            </thead>
            <tbody>
              {personnel.map(p => (
                <tr key={p.id}>
                  <td>{p.firstName} {p.lastName}</td>
                  <td className="font-mono">{p.nationalCode}</td>
                  <td>{p.mobile}</td>
                  <td>{p.contract?.name}</td>
                  <td>
                    <span className={`badge badge-${p.isActive ? 'success' : 'secondary'}`}>
                      {p.isActive ? 'فعال' : 'غیرفعال'}
                    </span>
                  </td>
                  <td>{p._count?.payslips ?? 0}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

export default function PersonnelPage() {
  return (
    <Suspense fallback={<div className="p-6">در حال بارگذاری...</div>}>
      <PersonnelList />
    </Suspense>
  )
}
