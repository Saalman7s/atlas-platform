// Source: apps/etebar/hooks/use-file-upload.ts
import { useMutation } from '@tanstack/react-query'
import { toast } from 'sonner'

interface UploadOptions {
  bucket?: string
  folder?: string
}

interface UploadResult {
  url: string
  fileName: string
  bucket: string
  size: number
  contentType: string
}

/**
 * Hook برای آپلود فایل به S3
 */
export function useFileUpload(options?: UploadOptions) {
  return useMutation({
    mutationFn: async (file: File): Promise<UploadResult> => {
      const formData = new FormData()
      formData.append('file', file)
      if (options?.bucket) formData.append('bucket', options.bucket)
      if (options?.folder) formData.append('folder', options.folder)

      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      })

      const result = await response.json()

      if (!result.success) {
        throw new Error(result.error || 'خطا در آپلود فایل')
      }

      return result.data
    },
    onError: (error: Error) => {
      toast.error(error.message || 'خطا در آپلود فایل')
    },
  })
}

/**
 * Hook برای آپلود چند فایل
 */
export function useMultiFileUpload(options?: UploadOptions) {
  return useMutation({
    mutationFn: async (files: File[]): Promise<UploadResult[]> => {
      const results: UploadResult[] = []

      for (const file of files) {
        const formData = new FormData()
        formData.append('file', file)
        if (options?.bucket) formData.append('bucket', options.bucket)
        if (options?.folder) formData.append('folder', options.folder)

        const response = await fetch('/api/upload', {
          method: 'POST',
          body: formData,
        })

        const result = await response.json()

        if (!result.success) {
          throw new Error(result.error || 'خطا در آپلود فایل')
        }

        results.push(result.data)
      }

      return results
    },
    onError: (error: Error) => {
      toast.error(error.message || 'خطا در آپلود فایل‌ها')
    },
  })
}
