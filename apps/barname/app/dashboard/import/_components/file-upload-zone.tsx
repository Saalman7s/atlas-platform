// Source: apps/etebar/components/shared/excel-import/file-upload-zone.tsx (colocated per card rule 3)
//
// کارت ۲۹ — سنجش «معادل core»: دو نامزد در `@atlas/ui` بود و فقط یکی جور است.
//   • `FileUpload` (`components/ui/file-upload.tsx`) جور **نیست**: آپلودِ S3 است
//     (`useS3FileUpload` + bucket/folder، نتیجه‌اش یک URL). این‌جا فایل اصلاً آپلود نمی‌شود؛
//     در مرورگر با `analyzeExcelFile` خوانده می‌شود و خودِ `File` به صفحه برمی‌گردد. ضمناً
//     drag-drop ندارد.
//   • `useFileUpload` (`hooks/use-file-upload.ts`، hook ی headless ی مترونیک) هر سه خواسته را
//     می‌پوشاند: drag-drop (`handleDragEnter/Leave/Over/Drop` + `isDragging`)، اعتبارسنجی
//     `accept`، و input ی پنهان با `getInputProps`/`openFileDialog`. پس این فایل پوسته‌ی نازکی
//     روی آن شد و markup و نام/propهای `FileUploadZone` دست‌نخورده ماندند.
//
// دو چیز که نسخه‌ی دستی نداشت و با سوییچ اضافه شد:
//   ۱. **فایل نامعتبر دیگر بی‌صدا پذیرفته نمی‌شود.** نسخه‌ی قبلی `accept` را فقط روی دیالوگ
//      انتخاب فایل می‌گذاشت؛ هر چیزی که روی ناحیه رها می‌شد — PDF، عکس — مستقیم به
//      `onFileSelect` می‌رفت و خطا تازه در `analyzeExcelFile` درمی‌آمد. hook ی core پیش از
//      callback اعتبار می‌سنجد و این‌جا پیام فارسی می‌گیرد (متن خطای خود hook انگلیسی است).
//   ۲. بازخورد دیداری هنگام کشیدن فایل روی ناحیه (`isDragging`).
//
// منبع حقیقتِ «فایل انتخاب‌شده» همچنان prop ی `selectedFile` ی والد است، نه state ی hook:
// صفحه‌ی `import` با «ورود فایل دیگر» آن را `null` می‌کند و دو state باید یکی بماند.
'use client'

import { useCallback } from 'react'
import { KeenIcon, useFileUpload, type FileWithPreview } from '@atlas/ui'

interface FileUploadZoneProps {
  onFileSelect: (file: File) => void
  selectedFile: File | null
  accept?: string
}

export function FileUploadZone({
  onFileSelect,
  selectedFile,
  accept = '.xlsx,.xls',
}: FileUploadZoneProps) {
  const handleFilesAdded = useCallback(
    (added: FileWithPreview[]) => {
      const first = added[0]?.file
      if (first instanceof File) onFileSelect(first)
    },
    [onFileSelect],
  )

  const [{ isDragging, errors }, { handleDragEnter, handleDragLeave, handleDragOver, handleDrop, openFileDialog, getInputProps }] =
    useFileUpload({ accept, multiple: false, onFilesAdded: handleFilesAdded })

  return (
    <div
      onDragEnter={handleDragEnter}
      onDragLeave={handleDragLeave}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
      data-dragging={isDragging || undefined}
      className="border-2 border-dashed border-border rounded-lg p-8 text-center hover:border-primary transition-colors data-[dragging=true]:border-primary data-[dragging=true]:bg-primary/5"
    >
      <div className="flex flex-col items-center gap-4">
        <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
          <KeenIcon icon="file-up" className="text-3xl text-primary" />
        </div>

        {selectedFile ? (
          <div className="flex flex-col items-center gap-2">
            <p className="text-sm font-medium text-foreground">{selectedFile.name}</p>
            <p className="text-xs text-muted-foreground">
              {(selectedFile.size / 1024).toFixed(2)} KB
            </p>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2">
            <p className="text-sm font-medium text-foreground">
              فایل اکسل را اینجا بکشید یا کلیک کنید
            </p>
            <p className="text-xs text-muted-foreground">فرمت‌های پشتیبانی شده: {accept}</p>
          </div>
        )}

        {errors.length > 0 ? (
          <p className="text-xs text-destructive">
            این فایل پذیرفته نشد — فقط {accept} خوانده می‌شود.
          </p>
        ) : null}

        <input {...getInputProps()} className="hidden" />
        <button
          type="button"
          onClick={openFileDialog}
          className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors text-sm font-medium cursor-pointer"
        >
          <KeenIcon icon="folder" />
          انتخاب فایل
        </button>
      </div>
    </div>
  )
}
