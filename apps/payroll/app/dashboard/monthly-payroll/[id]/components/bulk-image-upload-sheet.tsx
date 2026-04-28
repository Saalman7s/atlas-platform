'use client'

import { useState, useRef } from 'react'
import { CloudUpload, X, File, CheckCircle2, XCircle, AlertCircle } from 'lucide-react'
import { toast } from 'sonner'
import {
  Sheet, SheetContent, SheetHeader, SheetTitle, SheetBody, SheetFooter, SheetClose,
  Button, Label, Badge, Alert, AlertTitle, AlertDescription,
} from '@atlas/ui'
import { cn } from '@/lib/utils'

interface UploadDetail {
  fileName: string
  status: 'success' | 'failed' | 'unassigned'
  personnelName?: string
  message?: string
}

interface UploadResult {
  summary: { total: number; success: number; failed: number; unassigned: number }
  details: UploadDetail[]
}

interface BulkImageUploadSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  monthlyPayrollId: string
  onSuccess: () => void
}

export function BulkImageUploadSheet({
  open,
  onOpenChange,
  monthlyPayrollId,
  onSuccess,
}: BulkImageUploadSheetProps) {
  const [files, setFiles] = useState<File[]>([])
  const [isDragging, setIsDragging] = useState(false)
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<UploadResult | null>(null)
  const [error, setError] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    const dropped = Array.from(e.dataTransfer.files).filter(
      f => f.type === 'application/pdf' || f.type.startsWith('image/')
    )
    setFiles(prev => [...prev, ...dropped])
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const selected = Array.from(e.target.files).filter(
        f => f.type === 'application/pdf' || f.type.startsWith('image/')
      )
      setFiles(prev => [...prev, ...selected])
    }
  }

  const removeFile = (index: number) => {
    setFiles(prev => prev.filter((_, i) => i !== index))
  }

  const handleSubmit = async () => {
    if (!files.length) {
      setError('لطفاً حداقل یک فایل انتخاب کنید')
      return
    }
    setLoading(true)
    setError('')
    setResult(null)
    
    const fd = new FormData()
    fd.append('monthlyPayrollId', monthlyPayrollId)
    files.forEach(f => fd.append('files', f))
    
    const res = await fetch('/api/payroll-items/bulk-image-upload', { method: 'POST', body: fd })
    const data = await res.json()
    
    if (res.ok) {
      setResult(data)
      toast.success(`آپلود کامل شد — ${data.summary?.success} موفق از ${data.summary?.total}`)
      setFiles([])
      onSuccess()
    } else {
      setError(data.error || 'خطا در آپلود دسته‌ای')
    }
    setLoading(false)
  }

  const handleClose = () => {
    if (!loading) {
      setFiles([])
      setResult(null)
      setError('')
      onOpenChange(false)
    }
  }

  return (
    <Sheet open={open} onOpenChange={handleClose}>
      <SheetContent side="left" className="p-0 gap-0 sm:w-[600px] sm:max-w-none">
        <SheetHeader className="p-5 border-b border-border">
          <SheetTitle>آپلود دسته‌ای تصویر فیش حقوقی</SheetTitle>
        </SheetHeader>
        
        <SheetBody className="p-5 space-y-5">
          {error && (
            <Alert variant="destructive">
              <AlertCircle className="size-4" />
              <AlertTitle>خطا</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {/* Drag & Drop Zone */}
          <div className="flex flex-col gap-2">
            <Label>فایل‌های تصویر یا PDF</Label>
            <div
              onDrop={handleDrop}
              onDragOver={(e) => { e.preventDefault(); setIsDragging(true) }}
              onDragLeave={() => setIsDragging(false)}
              className={cn(
                'border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors',
                isDragging ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50'
              )}
              onClick={() => fileRef.current?.click()}
            >
              <CloudUpload className="size-12 mx-auto mb-4 text-muted-foreground" />
              <p className="text-sm font-medium mb-1">فایل‌ها را اینجا بکشید یا کلیک کنید</p>
              <p className="text-xs text-muted-foreground">
                نام فایل باید شامل کد ملی یا کد پرسنلی باشد
              </p>
              <input
                ref={fileRef}
                type="file"
                multiple
                accept="image/*,application/pdf"
                onChange={handleFileChange}
                className="hidden"
              />
            </div>
          </div>

          {/* Selected Files */}
          {files.length > 0 && (
            <div className="flex flex-col gap-2">
              <Label>فایل‌های انتخاب شده ({files.length})</Label>
              <div className="max-h-48 overflow-y-auto space-y-2">
                {files.map((file, i) => (
                  <div key={i} className="flex items-center gap-2 p-2 bg-muted rounded-lg">
                    <File className="size-4 text-muted-foreground shrink-0" />
                    <span className="text-sm flex-1 truncate">{file.name}</span>
                    <span className="text-xs text-muted-foreground shrink-0">
                      {(file.size / 1024 / 1024).toFixed(2)} MB
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      mode="icon"
                      onClick={() => removeFile(i)}
                      disabled={loading}
                    >
                      <X className="size-4" />
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Results */}
          {result && (
            <div className="flex flex-col gap-3">
              <div className="grid grid-cols-3 gap-2">
                <Badge variant="success" appearance="light" className="justify-center py-2">
                  <CheckCircle2 className="size-4 me-1" />
                  موفق: {result.summary.success}
                </Badge>
                <Badge variant="destructive" appearance="light" className="justify-center py-2">
                  <XCircle className="size-4 me-1" />
                  ناموفق: {result.summary.failed}
                </Badge>
                <Badge variant="warning" appearance="light" className="justify-center py-2">
                  <AlertCircle className="size-4 me-1" />
                  نامشخص: {result.summary.unassigned}
                </Badge>
              </div>

              <div className="max-h-64 overflow-y-auto space-y-2">
                {result.details.map((detail, i) => (
                  <div key={i} className="flex items-start gap-2 p-2 bg-muted rounded-lg text-sm">
                    {detail.status === 'success' && <CheckCircle2 className="size-4 text-success shrink-0 mt-0.5" />}
                    {detail.status === 'failed' && <XCircle className="size-4 text-destructive shrink-0 mt-0.5" />}
                    {detail.status === 'unassigned' && <AlertCircle className="size-4 text-warning shrink-0 mt-0.5" />}
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">{detail.fileName}</p>
                      {detail.personnelName && <p className="text-xs text-muted-foreground">{detail.personnelName}</p>}
                      {detail.message && <p className="text-xs text-muted-foreground">{detail.message}</p>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </SheetBody>

        <SheetFooter className="p-5 border-t border-border">
          <SheetClose asChild>
            <Button variant="outline" disabled={loading}>بستن</Button>
          </SheetClose>
          <Button onClick={handleSubmit} disabled={loading || files.length === 0}>
            {loading ? 'در حال آپلود...' : 'آپلود'}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
