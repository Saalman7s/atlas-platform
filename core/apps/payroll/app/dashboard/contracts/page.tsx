'use client'
import { useEffect, useState } from 'react'

export default function ContractsPage() {
  const [contracts, setContracts] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/payroll-contracts')
      .then(r => r.json())
      .then(d => { setContracts(d.data || []); setLoading(false) })
  }, [])

  if (loading) return <div className="p-6">در حال بارگذاری...</div>

  return (
    <div className="container-fluid py-5">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-bold">پیمان‌ها</h2>
        <a href="/dashboard/contracts/new" className="btn btn-primary btn-sm">+ پیمان جدید</a>
      </div>
      <div className="card">
        <table className="table">
          <thead>
            <tr>
              <th>نام پیمان</th><th>شهر</th><th>تعداد پرسنل</th><th>وضعیت</th><th>عملیات</th>
            </tr>
          </thead>
          <tbody>
            {contracts.map(c => (
              <tr key={c.id}>
                <td>{c.name}</td>
                <td>{c.city}</td>
                <td>{c._count?.personnel ?? 0}</td>
                <td>
                  <span className={`badge badge-${c.isActive ? 'success' : 'secondary'}`}>
                    {c.isActive ? 'فعال' : 'غیرفعال'}
                  </span>
                </td>
                <td>
                  <a href={`/dashboard/contracts/${c.id}`} className="btn btn-sm btn-light">جزئیات</a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
