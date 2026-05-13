// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/account/members/import-members/components/file-upload-zone.tsx

'use client'

import { useCallback } from 'react'
import { KeenIcon } from '@/components/ui/keenicons'

interface FileUploadZoneProps {
  onFileSelect: (file: File) => void
  selectedFile: File | null
  accept?: string
}

export function FileUploadZone({
  onFileSelect,
  selectedFile,
  accept = '.xlsx,.xls'
}: FileUploadZoneProps) {
  const handleDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault()
      const file = e.dataTransfer.files[0]
      if (file) {
        onFileSelect(file)
      }
    },
    [onFileSelect]
  )

  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
  }, [])

  const handleFileInput = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0]
      if (file) {
        onFileSelect(file)
      }
    },
    [onFileSelect]
  )

  return (
    <div
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      className="border-2 border-dashed border-border rounded-lg p-8 text-center hover:border-primary transition-colors"
    >
      <div className="flex flex-col items-center gap-4">
        <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
          <KeenIcon icon="file-up" className="text-3xl text-primary" />
        </div>
        
        {selectedFile ? (
          <div className="flex flex-col items-center gap-2">
            <p className="text-sm font-medium text-foreground">
              {selectedFile.name}
            </p>
            <p className="text-xs text-muted-foreground">
              {(selectedFile.size / 1024).toFixed(2)} KB
            </p>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2">
            <p className="text-sm font-medium text-foreground">
              فایل اکسل را اینجا بکشید یا کلیک کنید
            </p>
            <p className="text-xs text-muted-foreground">
              فرمت‌های پشتیبانی شده: .xlsx, .xls
            </p>
          </div>
        )}

        <label className="cursor-pointer">
          <input
            type="file"
            accept={accept}
            onChange={handleFileInput}
            className="hidden"
          />
          <span className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors text-sm font-medium">
            <KeenIcon icon="folder" />
            انتخاب فایل
          </span>
        </label>
      </div>
    </div>
  )
}
