export interface PriceCampaignRow {
  id: string
  organizationId: string
  title: string
  percent: number
  roundStep: number
  charmDelta: number
  startsAt: string
  endsAt: string | null
  isActive: boolean
  categoryIds: string[]
  createdAt: string
  updatedAt: string
}

export interface PriceCampaignListResponse {
  success: true
  data: { items: PriceCampaignRow[] }
}

export interface PriceCampaignPayload {
  title: string
  percent: number
  roundStep: number
  charmDelta: number
  startsAt: string
  endsAt: string | null
  isActive: boolean
  categoryIds: string[]
}
