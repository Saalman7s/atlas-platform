export interface PreviewRow {
  rowNumber: number
  cells: string[]
}

export interface Summary {
  availableSheets?: string[]
  previewRows?: PreviewRow[]
  workbookData?: string
  totalRows?: number
  headers?: string[]
  sampleData?: any[]
  created?: number
  updated?: number
  skipped?: number
  errors?: number
}

export interface ImportDetail {
  id: string
  contractId: string
  fileName: string
  fileSize: number
  status: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED'
  uploadedAt: string
  processedAt: string | null
  errorMessage: string | null
  columnMapping: Record<string, string> | null
  summary: Summary
  report?: Array<{
    rowNumber: number
    status: 'created' | 'updated' | 'skipped' | 'error'
    message: string
    data?: {
      firstName?: string
      lastName?: string
      nationalCode?: string
      personnelCode?: string
    }
  }>
  importMode: string
  overwriteExisting: boolean
  contract: {
    id: string
    name: string
    province?: string | null
    city?: string | null
  }
  uploadedBy: {
    name: string
  }
}

export const FIELD_DEFINITIONS = [
  { key: 'firstName', label: 'نام', required: true },
  { key: 'lastName', label: 'نام خانوادگی', required: true },
  { key: 'nationalCode', label: 'کد ملی', required: true },
  { key: 'mobile', label: 'موبایل', required: false },
  { key: 'personnelCode', label: 'کد پرسنلی', required: true },
  { key: 'joinDate', label: 'تاریخ استخدام', required: false },
]
