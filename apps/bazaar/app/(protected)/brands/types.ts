// Q8=ب — برند کامل: کد، فعال/غیرفعال، لوگو، یادداشت
export interface BrandRow {
  id: string
  organizationId: string
  name: string
  slug: string
  code: string | null
  isActive: boolean
  logoKey: string | null
  note: string | null
  createdAt: string
  updatedAt: string
}

export interface BrandListResponse {
  success: true
  data: {
    items: BrandRow[]
  }
}
