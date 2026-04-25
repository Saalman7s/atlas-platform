// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/account/members/import-members/
'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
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
import { Alert, AlertIcon, AlertTitle, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { toast } from 'sonner'

interface Contract {
  id: string
  name: string
  city: string
}

interface ImportPayrollSheetProps {
  open?: boolean
  onOpenChange?: (open: boolean) => void
}

export function ImportPayrollSheet({ open: controlledOpen, onOpenChange }: ImportPayrollSheetProps = {}) {
  const [internalOpen, setInternalOpen] = useState(false)
  const open = controlledOpen !== undefined ? controlledOpen : internalOpen
  const setOpen = onOpenChange || setInternalOpen
  const [contractId, setContractId] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [conflictData, setConflictData] = useState<any>(null)
  const queryClient = useQueryClient()

  const { data: contractsData } = useQuery<{ data: Contract[] }>({
    queryKey: ['payroll-contracts'],
    queryFn: () => fetch('/api/payroll-contracts').then((r) => r.json()),
  })

  const importMutation = useMutation({
    mutationFn: async (formData: FormData) => {
      const res = await fetch('/api/monthly-payroll/import', {
        method: 'POST',
        body: formData,
      })
      if (!res.ok) {
        const error = await res.json()
        // Handle conflict (already exists)
        if (error.error === 'ALREADY_EXISTS') {
          setConflictData(error)
          throw new Error('CONFLICT')
        }
        throw new Error(error.error || 'خطا در import')
      }
      return res.json()
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['monthly-payrolls'] })
      setOpen(false)
      setFile(null)
      setContractId('')
      setConflictData(null)
      
      toast.custom(
        () => (
          <Alert variant="mono" icon="success">
            <AlertIcon>
              <KeenIcon icon="check-circle" className="size-5 text-success" />
            </AlertIcon>
            <AlertTitle>Import موفق</AlertTitle>
            <AlertDescription>
              {data.summary.imported} رکورد با موفقیت import شد
              {data.summary.autoCreated > 0 && ` — ${data.summary.autoCreated} پرسنل جدید ثبت شد`}
              {data.summary.unmatched > 0 && ` — ${data.summary.unmatched} رکورد بدون کد ملی`}
            </AlertDescription>
          </Alert>
        ),
        { position: 'top-center' }
      )
    },
    onError: (error: Error) => {
      // Don't show toast for conflict, we handle it with UI
      if (error.message === 'CONFLICT') {
        return
      }
      
      toast.custom(
        () => (
          <Alert variant="mono" icon="destructive">
            <AlertIcon>
              <KeenIcon icon="cross-circle" className="size-5 text-destructive" />
            </AlertIcon>
            <AlertTitle>خطا در import</AlertTitle>
            <AlertDescription>{error.message}</AlertDescription>
          </Alert>
        ),
        { position: 'top-center' }
      )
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
    const excelFile = files.find((f) =>
      f.name.endsWith('.xlsx') || f.name.endsWith('.xls')
    )
    if (excelFile) {
      setFile(excelFile)
    }
  }

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (files && files[0]) {
      setFile(files[0])
    }
  }

  const handleImport = () => {
    if (!contractId || !file) return

    const formData = new FormData()
    formData.append('contractId', contractId)
    formData.append('file', file)
    if (conflictData) {
      formData.append('replaceExisting', 'true')
    }

    importMutation.mutate(formData)
  }

  const contracts = contractsData?.data || []

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetContent side="left" className="w-full sm:max-w-lg">
        <SheetHeader>
          <SheetTitle>Import حقوق ماهانه از Excel</SheetTitle>
        </SheetHeader>
        <SheetBody className="space-y-6 overflow-y-auto max-h-[calc(100vh-200px)]">
          {conflictData && (
            <Alert variant="destructive" icon="warning">
              <AlertIcon>
                <KeenIcon icon="information-5" className="size-5" />
              </AlertIcon>
              <AlertTitle>هشدار: داده‌های قبلی موجود است</AlertTitle>
              <AlertDescription>
                <div className="space-y-3">
                  <p>{conflictData.message}</p>
                  <p className="text-sm">
                    تعداد فیش‌های موجود: <Badge variant="warning">{conflictData.existingData.itemsCount}</Badge>
                  </p>
                  <p className="text-sm font-semibold bg-destructive/10 p-3 rounded border border-destructive/20">
                    ⚠️ با ادامه، تمامی داده‌های قبلی حذف و داده‌های جدید جایگزین می‌شوند.
                  </p>
                  <Button variant="outline" size="sm" onClick={() => setConflictData(null)}>
                    انصراف
                  </Button>
                </div>
              </AlertDescription>
            </Alert>
          )}

          <Alert variant="info" icon="info" appearance="light">
            <AlertIcon>
              <KeenIcon icon="information-2" className="size-5" />
            </AlertIcon>
            <AlertDescription>
              فایل Excel باید شامل شیت‌های "حقوق فروردین" و "گازکارت فروردین" باشد
            </AlertDescription>
          </Alert>

          <div className="space-y-2">
            <Label htmlFor="contract">پیمان</Label>
            <Select value={contractId} onValueChange={setContractId}>
              <SelectTrigger id="contract">
                <SelectValue placeholder="انتخاب پیمان" />
              </SelectTrigger>
              <SelectContent>
                {contracts.map((contract) => (
                  <SelectItem key={contract.id} value={contract.id}>
                    {contract.name} - {contract.city}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>فایل Excel</Label>
            <div
              className={`rounded-lg border-2 border-dashed p-8 text-center transition-colors ${
                isDragging
                  ? 'border-primary bg-primary/5'
                  : 'border-muted-foreground/25'
              }`}
              onDragEnter={handleDragEnter}
              onDragLeave={handleDragLeave}
              onDragOver={handleDragOver}
              onDrop={handleDrop}
            >
              <input
                type="file"
                accept=".xlsx,.xls"
                onChange={handleFileSelect}
                className="sr-only"
                id="file-upload"
              />
              {file ? (
                <div className="space-y-2">
                  <KeenIcon icon="file-sheet" className="size-12 mx-auto text-success" />
                  <p className="font-medium">{file.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {(file.size / 1024 / 1024).toFixed(2)} MB
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setFile(null)}
                  >
                    حذف فایل
                  </Button>
                </div>
              ) : (
                <div className="space-y-2">
                  <KeenIcon icon="file-up" className="size-12 mx-auto text-muted-foreground" />
                  <p className="text-sm text-muted-foreground">
                    فایل را اینجا بکشید یا کلیک کنید
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => document.getElementById('file-upload')?.click()}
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
            onClick={handleImport}
            disabled={(!contractId || !file || importMutation.isPending) && !conflictData}
          >
            {importMutation.isPending ? (
              <>
                <KeenIcon icon="loading" className="size-4 me-2 animate-spin" />
                در حال Import...
              </>
            ) : (
              <>
                <KeenIcon icon="check" className="size-4 me-2" />
                {conflictData ? 'تایید و جایگزینی' : 'Import'}
              </>
            )}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
