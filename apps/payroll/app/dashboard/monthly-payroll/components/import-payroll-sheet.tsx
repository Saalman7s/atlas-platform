'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { useQuery, useMutation } from '@tanstack/react-query'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetBody,
  SheetFooter,
} from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import { KeenIcon } from '@/components/ui/keen-icon'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Label } from '@/components/ui/label'
import { toast } from 'sonner'
import { getJalaliYear, getJalaliMonth } from '@atlas/persian-date'

interface Contract {
  id: string
  name: string
  province?: string | null
  city: string
}

interface ImportPayrollSheetProps {
  open?: boolean
  onOpenChange?: (open: boolean) => void
}

export function ImportPayrollSheet({ open: controlledOpen, onOpenChange }: ImportPayrollSheetProps = {}) {
  const router = useRouter()
  const [internalOpen, setInternalOpen] = useState(false)
  const open = controlledOpen !== undefined ? controlledOpen : internalOpen
  const setOpen = onOpenChange || setInternalOpen
  const [contractId, setContractId] = useState('')
  const [importMethod, setImportMethod] = useState<'excel' | 'image'>('excel')
  const [year, setYear] = useState(getJalaliYear())
  const [month, setMonth] = useState(getJalaliMonth())
  const [file, setFile] = useState<File | null>(null)
  const [isDragging, setIsDragging] = useState(false)

  const { data: contractsData } = useQuery<{ success: boolean; data: Contract[] }>({
    queryKey: ['payroll-contracts'],
    queryFn: () => fetch('/api/payroll-contracts').then((r) => r.json()),
  })

  const uploadMutation = useMutation({
    mutationFn: async (formData: FormData) => {
      const endpoint = importMethod === 'excel' ? '/api/payroll-import' : '/api/monthly-payroll/import'
      const res = await fetch(endpoint, {
        method: 'POST',
        body: formData,
      })
      if (!res.ok) {
        const error = await res.json()
        throw new Error(error.error || 'خطا در آپلود')
      }
      return res.json()
    },
    onSuccess: (data) => {
      setOpen(false)
      setFile(null)
      setContractId('')
      toast.success('فایل با موفقیت آپلود شد')
      
      if (importMethod === 'excel') {
        // Redirect to mapping page for Excel
        router.push(`/dashboard/monthly-payroll/bulk-import/${data.importId}`)
      } else {
        // Refresh for image upload
        router.refresh()
      }
    },
    onError: (error: Error) => {
      toast.error(error.message || 'خطا در آپلود فایل')
    },
  })

  const handleDragEnter = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(true)
  }

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)

    const files = Array.from(e.dataTransfer.files)
    
    if (importMethod === 'excel') {
      const excelFile = files.find((f) =>
        f.name.endsWith('.xlsx') || f.name.endsWith('.xls')
      )
      if (excelFile) {
        setFile(excelFile)
      } else {
        toast.error('لطفاً یک فایل Excel انتخاب کنید')
      }
    } else {
      const zipFile = files.find((f) => f.name.endsWith('.zip'))
      if (zipFile) {
        setFile(zipFile)
      } else {
        toast.error('لطفاً یک فایل ZIP انتخاب کنید')
      }
    }
  }

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (files && files[0]) {
      setFile(files[0])
    }
  }

  const handleUpload = () => {
    if (!contractId || !file) return

    const formData = new FormData()
    formData.append('file', file)
    formData.append('contractId', contractId)
    formData.append('month', month.toString())
    formData.append('year', year.toString())
    
    if (importMethod === 'image') {
      formData.append('importMethod', 'image')
    }

    uploadMutation.mutate(formData)
  }

  const contracts = contractsData?.data || []
  
  const monthNames = [
    'فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور',
    'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'
  ]

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetContent side="left" className="w-full sm:max-w-lg">
        <SheetHeader>
          <SheetTitle>ایجاد حقوق ماهانه</SheetTitle>
        </SheetHeader>
        <SheetBody className="space-y-6 overflow-y-auto max-h-[calc(100vh-200px)]">
          <div className="space-y-2">
            <Label>روش بارگذاری</Label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  setImportMethod('excel')
                  setFile(null)
                }}
                className={`p-4 rounded-lg border-2 transition-colors ${
                  importMethod === 'excel'
                    ? 'border-primary bg-primary/5'
                    : 'border-border hover:border-primary/50'
                }`}
              >
                <KeenIcon icon="file-sheet" className="size-8 mx-auto mb-2" />
                <p className="text-sm font-medium">فایل Excel</p>
                <p className="text-xs text-muted-foreground mt-1">
                  ورود دسته‌ای از Excel
                </p>
              </button>
              <button
                type="button"
                onClick={() => {
                  setImportMethod('image')
                  setFile(null)
                }}
                className={`p-4 rounded-lg border-2 transition-colors ${
                  importMethod === 'image'
                    ? 'border-primary bg-primary/5'
                    : 'border-border hover:border-primary/50'
                }`}
              >
                <KeenIcon icon="file-up" className="size-8 mx-auto mb-2" />
                <p className="text-sm font-medium">فایل‌های تصویری</p>
                <p className="text-xs text-muted-foreground mt-1">
                  آپلود ZIP فیش‌ها
                </p>
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="contract">پیمان</Label>
            <Select value={contractId} onValueChange={setContractId}>
              <SelectTrigger id="contract">
                <SelectValue placeholder="پیمان را انتخاب کنید" />
              </SelectTrigger>
              <SelectContent>
                {contracts.map((contract) => (
                  <SelectItem key={contract.id} value={contract.id}>
                    {contract.name}
                    {contract.province ? ` - ${contract.province}` : ''}
                    {contract.city ? `، ${contract.city}` : ''}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="year">سال</Label>
              <Select value={year.toString()} onValueChange={(v) => setYear(parseInt(v))}>
                <SelectTrigger id="year">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {[1403, 1404, 1405].map((y) => (
                    <SelectItem key={y} value={y.toString()}>
                      {y}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="month">ماه</Label>
              <Select value={month.toString()} onValueChange={(v) => setMonth(parseInt(v))}>
                <SelectTrigger id="month">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {monthNames.map((name, idx) => (
                    <SelectItem key={idx + 1} value={(idx + 1).toString()}>
                      {name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label>فایل {importMethod === 'excel' ? 'Excel' : 'ZIP'}</Label>
            <input
              type="file"
              id="file-upload"
              className="hidden"
              accept={importMethod === 'excel' ? '.xlsx,.xls' : '.zip'}
              onChange={handleFileSelect}
            />
            <div
              className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors cursor-pointer ${
                isDragging
                  ? 'border-primary bg-primary/5'
                  : 'border-border hover:border-primary/50'
              }`}
              onDragEnter={handleDragEnter}
              onDragLeave={handleDragLeave}
              onDragOver={handleDragOver}
              onDrop={handleDrop}
              onClick={() => document.getElementById('file-upload')?.click()}
            >
              {file ? (
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <KeenIcon icon="file" className="size-8 text-success" />
                    <div className="text-start">
                      <p className="text-sm font-medium">{file.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {(file.size / 1024 / 1024).toFixed(2)} MB
                      </p>
                    </div>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation()
                      setFile(null)
                    }}
                  >
                    حذف فایل
                  </Button>
                </div>
              ) : (
                <div className="space-y-2">
                  <KeenIcon 
                    icon={importMethod === 'excel' ? 'file-sheet' : 'file-up'} 
                    className="size-12 mx-auto text-muted-foreground" 
                  />
                  <p className="text-sm text-muted-foreground">
                    {importMethod === 'excel' 
                      ? 'فایل Excel را اینجا بکشید یا کلیک کنید'
                      : 'فایل ZIP را اینجا بکشید یا کلیک کنید'}
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation()
                      document.getElementById('file-upload')?.click()
                    }}
                  >
                    انتخاب فایل
                  </Button>
                </div>
              )}
            </div>
          </div>
        </SheetBody>
        <SheetFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            انصراف
          </Button>
          <Button
            variant="primary"
            onClick={handleUpload}
            disabled={!contractId || !file || uploadMutation.isPending}
          >
            {uploadMutation.isPending ? (
              <>
                <KeenIcon icon="loading" className="size-4 me-2 animate-spin" />
                در حال آپلود...
              </>
            ) : (
              <>
                <KeenIcon icon="upload" className="size-4 me-2" />
                آپلود و ادامه
              </>
            )}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
