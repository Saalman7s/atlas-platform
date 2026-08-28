export interface SponsorAgreementRow {
  id: string
  exhibitionId: string | null
  exhibition: { id: string; title: string } | null
  companyPercent: number
  discountPercent: number
  ceilingPerPerson: number
  isActive: boolean
  createdAt: string
}

export interface SponsorCompanyRow {
  id: string
  organizationId: string
  name: string
  isActive: boolean
  createdAt: string
  updatedAt: string
  agreements: SponsorAgreementRow[]
}

export interface SponsorListResponse {
  success: true
  data: { items: SponsorCompanyRow[] }
}

export interface ExhibitionRow {
  id: string
  title: string
  startDate: string
  endDate: string
  location: string | null
}

export interface ExhibitionListResponse {
  success: true
  data: { items: ExhibitionRow[] }
}
