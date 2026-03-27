'use client'
import { useEffect, useState, useRef } from 'react'

export default function BulkUploadPage() {
  const [contracts, setContracts] = useState<any[]>([])
  const [contractId, setContractId] = useState('')
  const [month, setMonth] = useState('')
  const [year, setYear] = useState(new Date().getFullYear().toString())
  const [files, setFiles] = useState<FileList | null>(null)
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<any>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    fetch('/api/payroll-contracts')
      .then(r => r.json())
      .then(d => setContracts(d.data?.filter((c: any) => c.isActive) || []))
  }, [])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!contractId || !month || !year || !files?.length) return
    setLoading(true)
    const fd = new FormData()
    fd.append('contractId', contractId)
    fd.append('month', month)
    fd.append('year', year)
    for (const file of Array.from(files)) fd.append('files', file)
    const res = await fetch('/api/payslips/bulk-upload', { method: 'POST', body: fd })
    const data = await res.json()
    setResult(data)
    setLoading(false)
  }

  return (
    <div className="container-fluid py-5">
      <h2 className="text-xl font-bold mb-6">آپلود دسته‌ای فیش حقوقی</h2>
      <div className="card p-6 max-w-2xl">
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div>
            <label className="text-sm font-medium">پیمان</label>
            <select className="select select-bordered w-full mt-1" value={contractId} onChange={e => setContractId(e.target.value)} required>
              <option value="">انتخاب پیمان</option>
              {contracts.map(c => <option key={c.id} value={c.id}>{c.name} — {c.city}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium">ماه (۱-۱۲)</label>
              <input type="number" min={1} max={12} className="input input-bordered w-full mt-1" value={month} onChange={e => setMonth(e.target.value)} required />
            </div>
            <div>
              <label className="text-sm font-medium">سال</label>
              <input type="number" className="input input-bordered w-full mt-1" value={year} onChange={e => setYear(e.target.value)} required />
            </div>
          </div>
          <div>
            <label className="text-sm font-medium">فایل‌ها (PDF یا تصویر)</label>
            <input ref={fileRef} type="file" multiple accept=".pdf,image/*" className="file-input file-input-bordered w-full mt-1" onChange={e => setFiles(e.target.files)} required />
            <p className="text-xs text-muted-foreground mt-1">نام فایل باید با کد ملی یا کد پرسنلی شروع شود (مثال: 0012345678.pdf)</p>
          </div>
          <button type="submit" disabled={loading} className="btn btn-primary">
            {loading ? 'در حال آپلود...' : 'آپلود فایل‌ها'}
          </button>
        </form>
        {result && (
          <div className="mt-6">
            <div className="grid grid-cols-3 gap-3 mb-4">
              <div className="card p-3 text-center"><div className="text-2xl font-bold text-success">{result.summary?.success}</div><div className="text-xs">موفق</div></div>
              <div className="card p-3 text-center"><div className="text-2xl font-bold text-destructive">{result.summary?.failed}</div><div className="text-xs">ناموفق</div></div>
              <div className="card p-3 text-center"><div className="text-2xl font-bold text-warning">{result.summary?.unassigned}</div><div className="text-xs">بدون پرسنل</div></div>
            </div>
            <div className="flex flex-col gap-1 max-h-60 overflow-y-auto">
              {result.details?.map((d: any, i: number) => (
                <div key={i} className={`text-xs p-2 rounded flex justify-between ${d.status === 'success' ? 'bg-success/10' : d.status === 'failed' ? 'bg-destructive/10' : 'bg-warning/10'}`}>
                  <span className="font-mono">{d.fileName}</span>
                  <span>{d.personnelName || d.message}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
