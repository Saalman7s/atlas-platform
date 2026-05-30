// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/account/members/import-members/
'use client'

import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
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
import { Label } from '@/components/ui/label'
import { Alert, AlertIcon, AlertTitle, AlertDescription } from '@/components/ui/alert'
import { toast } from 'sonner'

interface UploadPayslipImageSheetProps {
  open?: boolean
  onOpenChange?: (open: boolean) => void
  itemId: string
}

export function UploadPayslipImageSheet({ 
  open: controlledOpen, 
  onOpenChange,
  itemId 
}: UploadPayslipImageSheetProps) {
  const [internalOpen, setInternalOpen] = useState(false)
  const open = controlledOpen !== undefined ? controlledOpen : internalOpen
  const setOpen = onOpenChange || setInternalOpen
  const [file, setFile] = useState<File | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const queryClient = useQueryClient()

  const uploadMutation = useMutation({
    mutationFn: async (formData: FormData) => {
      const res = await fetch(`/api/payroll-items/${itemId}/upload-image`, {
        method: 'POST',
        body: formData,
      })
      if (!res.ok) {
        const error = await res.json()
        throw new Error(error.error || 'خطا در آپلود تصویر')
      }
      return res.json()
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['payroll-item', itemId] })
      setOpen(false)
      setFile(null)
      toast.success('تصویر با موفقیت آپلود شد')
      window.location.reload()
    },
    onError: (error: Error) => {
      toast.error(error.message)
    },
  })

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(true)
  }

  const handleDragLeave = () => {
    setIsDragging(false)
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    const droppedFile = e.dataTransfer.files[0]
    if (droppedFile && ['image/jpeg', 'image/png', 'application/pdf'].includes(droppedFile.type)) {
      setFile(droppedFile)
    }
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0]
    if (selectedFile) {
      setFile(selectedFile)
    }
  }

  const handleUpload = () => {
    if (!file) return

    const formData = new FormData()
    formData.append('file', file)

    uploadMutation.mutate(formData)
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetContent className="flex flex-col">
        <SheetHeader>
          <SheetTitle>آپلود تصویر جایگزین</SheetTitle>
        </SheetHeader>

        <SheetBody className="flex-1 overflow-y-auto">
          <div className="space-y-5">
            <Alert variant="mono" icon="info">
              <AlertIcon>
                <KeenIcon icon="information-2" className="size-5 text-info" />
              </AlertIcon>
              <AlertTitle>راهنما</AlertTitle>
              <AlertDescription>
                تصویر یا PDF فیش حقوقی را آپلود کنید. فرمت‌های مجاز: JPG, PNG, PDF
              </AlertDescription>
            </Alert>

            <div className="space-y-2">
              <Label>فایل تصویر</Label>
              <div
                className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
                  isDragging ? 'border-primary bg-primary/5' : 'border-border'
                }`}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
              >
                <input
                  type="file"
                  id="file-upload"
                  className="hidden"
                  accept="image/jpeg,image/png,application/pdf"
                  onChange={handleFileChange}
                />
                <label htmlFor="file-upload" className="cursor-pointer">
                  <KeenIcon icon="file-up" className="size-12 mx-auto mb-4 text-muted-foreground" />
                  <p className="text-sm text-muted-foreground mb-2">
                    فایل را اینجا بکشید یا کلیک کنید
                  </p>
                  <p className="text-xs text-muted-foreground">
                    JPG, PNG یا PDF (حداکثر 5MB)
                  </p>
                </label>
              </div>

              {file && (
                <div className="flex items-center justify-between p-3 bg-muted rounded-lg">
                  <div className="flex items-center gap-2">
                    <KeenIcon icon="file" className="size-5" />
                    <span className="text-sm">{file.name}</span>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setFile(null)}
                  >
                    <KeenIcon icon="trash" className="size-4" />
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
            disabled={!file || uploadMutation.isPending}
          >
            {uploadMutation.isPending ? (
              <>
                <KeenIcon icon="loading" className="size-4 animate-spin me-2" />
                در حال آپلود...
              </>
            ) : (
              <>
                <KeenIcon icon="check" className="me-2" />
                آپلود
              </>
            )}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
