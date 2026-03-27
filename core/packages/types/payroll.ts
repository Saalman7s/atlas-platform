export interface PayrollContractType {
  id: string
  name: string
  city: string
  startDate: Date
  endDate?: Date | null
  isActive: boolean
  managerUserId?: string | null
  createdAt: Date
  updatedAt: Date
}

export interface PayrollPersonnelType {
  id: string
  firstName: string
  lastName: string
  nationalCode: string
  mobile: string
  personnelCode: string
  contractId: string
  joinDate: Date
  leaveDate?: Date | null
  isActive: boolean
  createdAt: Date
  updatedAt: Date
}

export interface PayslipType {
  id: string
  personnelId: string
  month: number
  year: number
  fileUrl: string
  fileType: 'image' | 'pdf'
  uploadedById: string
  uploadType: 'single' | 'bulk'
  status: 'success' | 'failed' | 'unassigned'
  createdAt: Date
  updatedAt: Date
}

export interface CreatePayrollContractInput {
  name: string
  city: string
  startDate: Date
  endDate?: Date
  managerUserId?: string
}

export interface CreatePayrollPersonnelInput {
  firstName: string
  lastName: string
  nationalCode: string
  mobile: string
  personnelCode: string
  contractId: string
  joinDate: Date
}

export interface BulkUploadResult {
  total: number
  success: number
  failed: number
  unassigned: number
  details: Array<{
    fileName: string
    status: 'success' | 'failed' | 'unassigned'
    message?: string
    personnelName?: string
  }>
}
