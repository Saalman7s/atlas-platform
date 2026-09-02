export interface ExhibitionRow {
  id: string
  organizationId: string
  title: string
  startDate: string
  endDate: string
  location: string | null
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export interface ExhibitionListResponse {
  success: true
  data: { items: ExhibitionRow[] }
}

export interface ExhibitionPayload {
  title: string
  startDate: string
  endDate: string
  location?: string | null
}
