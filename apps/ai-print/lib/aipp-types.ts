export type ApiEnvelope<T> = {
  success: boolean;
  data: T;
};

export type AippAnalytics = {
  ordersCount: number;
  jobsCount: number;
  filesCount: number;
  totalRevenue: number;
};

export type AippProviderHealth = {
  provider: string;
  total: number;
  failed: number;
  successRate: number;
};

export type AippOrdersTimeseriesPoint = {
  date: string;
  count: number;
};

export type AippMetrics = {
  queue: {
    pendingJobs: number;
    runningJobs: number;
    queueLagSeconds: number;
  };
  failure: {
    totalJobs: number;
    failedJobs: number;
    failRate: number;
  };
  providerLatency: Array<{
    provider: string;
    avgLatencyMs: number;
    samples: number;
  }>;
};

export type AippOrderRow = {
  id: string;
  externalId: string | null;
  status: string;
  priority: string;
  totalPrice: number | null;
  createdAt: string;
};

export type AippJobRow = {
  id: string;
  status: string;
  provider: string | null;
  attempts: number;
  createdAt: string;
  order: {
    externalId: string | null;
    status: string;
  };
};

export type AippOrderSubmit = ApiEnvelope<{
  orderId: string;
  jobId: string;
  status: string;
}>;

export type AippUploadResponse = ApiEnvelope<{
  reused: boolean;
  inputFile: {
    id: string;
    mimeType: string;
    sizeBytes: number;
    createdAt: string;
  };
}>;

export type AippOrderDetail = {
  id: string;
  status: string;
  externalId: string | null;
  priority: string;
  modelTier: string;
  services: string[];
  customPrompt: string | null;
  outputCount: number;
  totalPrice: number | null;
  createdAt: string;
  updatedAt: string;
  files: Array<{
    id: string;
    type: 'ORIGINAL' | 'PREVIEW' | 'HQ' | 'PRINT_READY';
    key: string;
    mimeType: string;
    sizeBytes: number;
    downloadUrl: string;
    expirySeconds: number;
    createdAt: string;
  }>;
  jobs: Array<{
    id: string;
    status: string;
    provider: string | null;
    attempts: number;
    error: string | null;
    startedAt: string | null;
    completedAt: string | null;
    createdAt: string;
    updatedAt: string;
  }>;
};

export type AippOrderStatus = ApiEnvelope<{
  order: AippOrderDetail;
}>;

export type AippTenantTest = {
  success: boolean;
  tenant: {
    id: string;
    slug: string;
    name: string;
  };
};

export type AippTenantRow = {
  id: string;
  name: string;
  slug: string;
  domain: string | null;
  apiToken: string;
  webhookSecret: string;
  webhookUrl: string | null;
  defaultProvider: string;
  marginPercent: number | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  _count: { orders: number };
};

export type AippProviderConfigRow = {
  id: string;
  tenantId: string;
  provider: string;
  apiKey: string;
  model: string | null;
  premiumModel: string | null;
  costUsdStandard: number | null;
  costUsdPremium: number | null;
  isEnabled: boolean;
  createdAt: string;
  updatedAt: string;
};

export type AippTenantDetail = AippTenantRow & {
  providerConfigs: AippProviderConfigRow[];
};

export type AippProviderTestResult = {
  ok: boolean;
  message: string;
};

export type AippExchangeRateConfig = {
  apiUrl: string | null;
  apiKey: string | null;
  /** Only set when a raw custom header (not a plain Bearer token) was saved. */
  apiHeader: string | null;
  jsonPath: string | null;
  currentRateToman: number | null;
  currentRateUpdatedAt: string | null;
};

export type AippExchangeRateTestResult = {
  ok: boolean;
  message: string;
  rateToman?: number;
};

export type AippProviderConnectivity = {
  ok: boolean;
  timestamp: string;
  checks: Array<{
    provider: string;
    configured: boolean;
    ok: boolean;
    statusCode?: number;
    latencyMs?: number;
    reason?: string;
    error?: string;
  }>;
};
