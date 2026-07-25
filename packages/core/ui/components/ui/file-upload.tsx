'use client'

import { useState, useRef } from 'react'
import { Button } from './button'
import { KeenIcon } from './keenicons'
import { Alert, AlertIcon, AlertDescription } from './alert'
import { useS3FileUpload } from '../../hooks/use-s3-file-upload'
import { toast } from 'sonner'

interface FileUploadProps {
  bucket?: string
  folder?: string
  accept?: string
  maxSize?: number // MB
  onUploadComplete?: (url: string, fileName: string) => void
  disabled?: boolean
  label?: string
  value?: string // URL فایل آپلود شده قبلی
  autoUpload?: boolean // آپلود خودکار بعد از انتخاب فایل
}

/**
 * کامپوننت آپلود فایل
 *
 * @example
 * <FileUpload
 *   bucket="invoices"
 *   folder="2025/04"
 *   accept="application/pdf,image/*"
 *   maxSize={10}
 *   autoUpload={true}
 *   onUploadComplete={(url) => form.setValue('invoiceFileUrl', url)}
 * />
 */
export function FileUpload({
  bucket,
  folder,
  accept,
  maxSize = 10,
  onUploadComplete,
  disabled,
  label = 'انتخاب فایل',
  value,
  autoUpload = false,
}: FileUploadProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const uploadMutation = useS3FileUpload({ bucket, folder })

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    // بررسی حجم
    if (file.size > maxSize * 1024 * 1024) {
      toast.error(`حجم فایل نباید بیشتر از ${maxSize} مگابایت باشد`)
      return
    }

    setSelectedFile(file)

    // آپلود خودکار
    if (autoUpload) {
      try {
        const result = await uploadMutation.mutateAsync(file)
        toast.success('فایل با موفقیت آپلود شد')
        onUploadComplete?.(result.url, result.fileName)
        setSelectedFile(null)
        if (inputRef.current) inputRef.current.value = ''
      } catch (error) {
        // خطا در hook نمایش داده می‌شود
        setSelectedFile(null)
        if (inputRef.current) inputRef.current.value = ''
      }
    }
  }

  const handleUpload = async () => {
    if (!selectedFile) return

    try {
      const result = await uploadMutation.mutateAsync(selectedFile)
      toast.success('فایل با موفقیت آپلود شد')
      onUploadComplete?.(result.url, result.fileName)
      setSelectedFile(null)
      if (inputRef.current) inputRef.current.value = ''
    } catch (error) {
      // خطا در hook نمایش داده می‌شود
    }
  }

  const handleButtonClick = () => {
    inputRef.current?.click()
  }

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  }

  return (
    <div className="space-y-3">
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        onChange={handleFileSelect}
        className="hidden"
        disabled={disabled || uploadMutation.isPending}
      />

      <Alert variant="info" appearance="light" size="sm">
        <AlertIcon>
          <KeenIcon icon="information-2" />
        </AlertIcon>
        <AlertDescription>
          حداکثر حجم مجاز فایل: {maxSize} مگابایت
        </AlertDescription>
      </Alert>

      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="outline"
          onClick={handleButtonClick}
          disabled={disabled || uploadMutation.isPending}
        >
          {uploadMutation.isPending ? (
            <>
              <KeenIcon icon="loading" className="text-base me-2 animate-spin" />
              در حال آپلود...
            </>
          ) : (
            <>
              <KeenIcon icon="file" className="text-base me-2" />
              {label}
            </>
          )}
        </Button>

        {selectedFile && !autoUpload && (
          <Button
            type="button"
            variant="primary"
            onClick={handleUpload}
            disabled={uploadMutation.isPending}
          >
            {uploadMutation.isPending ? (
              <>
                <KeenIcon icon="loading" className="text-base me-2 animate-spin" />
                در حال آپلود...
              </>
            ) : (
              <>
                <KeenIcon icon="cloud-upload" className="text-base me-2" />
                آپلود
              </>
            )}
          </Button>
        )}
      </div>

      {selectedFile && !autoUpload && (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <KeenIcon icon="file" className="text-base" />
          <span>{selectedFile.name}</span>
          <span className="text-xs">({formatFileSize(selectedFile.size)})</span>
          <button
            type="button"
            onClick={() => {
              setSelectedFile(null)
              if (inputRef.current) inputRef.current.value = ''
            }}
            className="text-destructive hover:underline"
          >
            حذف
          </button>
        </div>
      )}

      {value && !selectedFile && (
        <div className="flex items-center gap-2 text-sm text-success">
          <KeenIcon icon="check-circle" className="text-base" />
          <span>فایل آپلود شده</span>
          <a
            href={value}
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary hover:underline"
          >
            مشاهده
          </a>
        </div>
      )}

      {uploadMutation.isError && (
        <div className="text-sm text-destructive">
          خطا در آپلود فایل. لطفاً دوباره تلاش کنید.
        </div>
      )}
    </div>
  )
}
