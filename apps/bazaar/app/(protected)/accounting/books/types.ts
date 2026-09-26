export interface BookSetRow {
  id: string
  organizationId: string
  code: string
  name: string
  isOfficial: boolean
  isDefault: boolean
  isActive: boolean
  note: string | null
  createdAt: string
  updatedAt: string
}

export interface BookSetListResponse {
  success: true
  data: {
    items: BookSetRow[]
  }
}
