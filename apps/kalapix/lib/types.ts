export interface KalapixIssue {
  id: number
  severity: string
  category: string
  message: string
  barcode: string
  details: string
  resolved: boolean
  createdAt: string
}

export interface KalapixLogEntry {
  id: number
  siteId: number
  action: string
  target: string
  status: string
  details: string
  createdAt: string
}

export interface KalapixSiteStats {
  id: number
  name: string
  domain: string
  skuSource: string
  wcSet: boolean
  wpSet: boolean
  total: number
  pending: number
  pendingReady: number
  pendingGoogle: number
  pendingNoImage: number
  pendingSnapp: number
  outdatedReady: number
  synced: number
  failed: number
  outdated: number
  hasImage: number
  notInWc: number
  wcProductCount: number
  wcNoBarcode: number
  runningJob: null
}

export interface KalapixStats {
  totalImages: number
  localImages: number
  googleImages: number
  verifiedImages: number
  googleUnverified: number
  snappVerified: number
  duplicateImages: number
  totalProducts: number
  matchedProducts: number
  unmatchedProducts: number
  totalSites: number
  sites: KalapixSiteStats[]
  issues: KalapixIssue[]
  recentLog: KalapixLogEntry[]
  imageCandidatesPending: number
}

export interface PaginatedResult<T> {
  items: T[]
  total: number
  page: number
  limit: number
}

export interface KalapixProduct {
  id: number
  barcode: string
  name: string
  nameNormalized: string
  rawCategory: string
  subcategory: string
  rawBrand: string
  description: string
  createdAt: string
  updatedAt: string
}

export interface KalapixProductMatch {
  id: number
  method: string
  confidence: number
  slot: number
  isVerified: boolean
  image: {
    id: number
    filename: string
    source: string
    verified: boolean
    imageUrl: string | null
  }
}

export interface KalapixProductDetail extends KalapixProduct {
  matches: KalapixProductMatch[]
}

export interface KalapixImage {
  id: number
  barcode: string
  source: string
  verified: boolean
  storageKey: string
  imageUrl: string | null
}

export interface KalapixCandidate {
  id: number
  barcode: string
  rank: number
  status: string
  productName: string | null
  imageUrl: string | null
}

export interface KalapixSnappMatch {
  id: number
  matchScore: number
  matchMethod: string
  status: string
  createdAt: string
  storeProductId: number
  sku: string
  barcode: string
  wcName: string
  siteId: number
  snappId: number
  snappTitle: string
  brandTitle: string
  categoryTitle: string
  subcategoryTitle: string
  productEntity: string
  description: string
  imageUrl: string
  minPrice: number
  vendorCode: string
}

export interface KalapixSite {
  id: number
  name: string
  domain: string
  wpUrl: string
  wcKey: string
  wpUser: string
  skuSource: string
  active: boolean
  wcProductCount: number
  wcNoBarcode: number
  placeholderPath: string | null
  wcSecretMasked: string
  wpAppPasswordMasked: string
  createdAt: string
  updatedAt: string
}

export interface KalapixConnectionCheck {
  ok: boolean
  msg: string
}

export interface KalapixSiteTestResult {
  wc: KalapixConnectionCheck
  wp: KalapixConnectionCheck
}
