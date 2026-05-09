// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/account/members/import-members/components/import.tsx

'use client'

import { useCallback, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { KeenIcon } from '@/components/ui/keenicons'

interface FileUploadZoneProps {
  accept?: string
  maxSize?: number
  onFileSelect: (file: File) => void
  disabled?: boolean
}

export function FileUploadZone({
  accept = '.xlsx,.xls',
  maxSize = 10 * 1024 * 1024, // 10MB
  onFileSelect,
  disabled = false,
}: FileUploadZoneProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [error, setError] = useState<string | null>(null)

  const handleFileChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0]
      setError(null)

      if (!file) {
        setSelectedFile(null)
        return
      }

      // Validate file type
      const extension = file.name.split('.').pop()?.toLowerCase()
      if (!extension || !['xlsx', 'xls'].includes(extension)) {
        setError('فقط فایل‌های Excel (.xlsx, .xls) مجاز هستند')
        setSelectedFile(null)
        return
      }

      // Validate file size
      if (file.size > maxSize) {
        setError(`حجم فایل نباید بیشتر از ${Math.round(maxSize / 1024 / 1024)} مگابایت باشد`)
        setSelectedFile(null)
        return
      }

      setSelectedFile(file)
      onFileSelect(file)
    },
    [maxSize, onFileSelect]
  )

  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex flex-col gap-5">
          <div className="flex flex-col gap-2.5">
            <label
              htmlFor="file-upload"
              className="flex items-center justify-center w-full h-32 border-2 border-dashed border-border rounded-lg cursor-pointer hover:border-primary transition-colors"
            >
              <div className="flex flex-col items-center gap-2">
                <KeenIcon icon="file-up" className="text-4xl text-muted-foreground" />
                <div className="text-sm text-center">
                  <span className="font-medium text-foreground">انتخاب فایل Excel</span>
                  <p className="text-muted-foreground mt-1">
                    یا فایل را اینجا بکشید و رها کنید
                  </p>
                </div>
              </div>
              <input
                id="file-upload"
                type="file"
                accept={accept}
                onChange={handleFileChange}
                disabled={disabled}
                className="hidden"
              />
            </label>

            {selectedFile && (
              <div className="flex items-center gap-3 p-3 bg-muted rounded-lg">
                <KeenIcon icon="file" className="text-2xl text-primary" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground truncate">
                    {selectedFile.name}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {(selectedFile.size / 1024).toFixed(2)} KB
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setSelectedFile(null)
                    setError(null)
                    const input = document.getElementById('file-upload') as HTMLInputElement
                    if (input) input.value = ''
                  }}
                  disabled={disabled}
                >
                  <KeenIcon icon="trash" />
                </Button>
              </div>
            )}

            {error && (
              <div className="flex items-center gap-2 p-3 bg-destructive/10 text-destructive rounded-lg">
                <KeenIcon icon="information-circle" className="text-xl" />
                <p className="text-sm">{error}</p>
              </div>
            )}
          </div>

          <div className="text-sm text-muted-foreground">
            <p className="font-medium mb-2">راهنما:</p>
            <ul className="list-disc list-inside space-y-1">
              <li>فایل باید شامل ستون‌های: نام، نام خانوادگی، کد پرسنلی، کد ملی، اعتبار ماهیانه باشد</li>
              <li>حداکثر حجم فایل: {Math.round(maxSize / 1024 / 1024)} مگابایت</li>
              <li>فرمت‌های مجاز: .xlsx, .xls</li>
            </ul>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
