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
  /** Confirmed "no verified image yet" — not a retryable failure, see docs/kalapix/ROADMAP.md */
  noImage: number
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

export interface KalapixDiscoveryStatus {
  paused: boolean
  barcode: string | null
  viewerUrl: string | null
  pausedAt: string | null
  resumedAt: string | null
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

export interface KalapixCandidateItem {
  id: number
  rank: number
  status: string
  sourceType: string
  selectable: boolean
  width: number
  height: number
  imageUrl: string | null
}

export interface KalapixCandidateGroup {
  barcode: string
  productName: string | null
  candidates: KalapixCandidateItem[]
}

export interface KalapixCandidateFacets {
  sourceTypes: { value: string; count: number }[]
  noVerifiedImageCount: number
  liveOnWcCount: number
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

export interface KalapixJobStatus {
  id: string | number
  queue: string
  name: string
  state: string
  progress: number | Record<string, unknown> | null
  data: unknown
  returnvalue: unknown
  failedReason: string | null
  attemptsMade: number
  timestamp: number
  processedOn: number | null
  finishedOn: number | null
}

export interface KalapixJobRef {
  jobId: string
  queue: string
}

export interface KalapixEnqueueResult {
  ok: boolean
  jobId?: string
  queue: string
}

export interface KalapixCancelResult {
  ok: boolean
  state: string
  message?: string
}

export interface KalapixCancelSyncResult {
  cancelled: string[]
  stillRunning: string[]
  alreadyFinished: string[]
  notFound: string[]
}

/** GET /sites/:id/sync/preview — dry-run size of what POST /sites/:id/sync would enqueue. */
export interface KalapixSyncPreview {
  total: number
  toEnqueue: number
  skipped: number
  byStatus: Record<string, number>
}

export interface KalapixPlanWcSync {
  totalNodes: number
  alreadyMapped: number
  toCreate: number
}

export interface KalapixCategorizationCoverage {
  eligible: number
  alreadyResolved: number
  mappable: number
}

export interface KalapixUnverifiedImage {
  id: number
  barcode: string
  productName: string | null
  width: number
  height: number
  createdAt: string
  imageUrl: string | null
  mahakCode: number | null
  wcSyncStatus: string | null
}

export interface KalapixUnverifiedImagesResult {
  items: KalapixUnverifiedImage[]
  total: number
  page: number
  perPage: number
}

export interface KalapixReplaceResult {
  ok: boolean
  slot: number | 'swap'
  barcode: string
  undoLogId: number
}

export interface KalapixRepairWecoboxResult {
  ok: boolean
  fixed: number
  barcodes: { barcode: string; count: number }[]
  undoLogId: number | null
}

/** A product that is live on WooCommerce but has no Image row. */
export interface KalapixMissingImageProduct {
  id: number
  barcode: string
  name: string
  nameNormalized: string
  rawCategory: string
  rawBrand: string
  description: string
  /** KPX-M12 — last «پیدا نشد»; non-null rows sort to the end of the list. */
  imageSkippedAt: string | null
  imageSkipCount: number
  createdAt: string
  updatedAt: string
}

/** Result of POST /api/v1/images — creates an image for a barcode with none. */
export interface KalapixCreateImageResult {
  ok: boolean
  image: {
    id: number
    barcode: string
    storageKey: string
    source: string
    verified: boolean
  }
}
