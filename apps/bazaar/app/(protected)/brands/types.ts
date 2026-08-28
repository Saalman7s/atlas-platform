export interface BrandRow {
  id: string
  organizationId: string
  name: string
  slug: string
  createdAt: string
  updatedAt: string
}

export interface BrandListResponse {
  success: true
  data: {
    items: BrandRow[]
  }
}
