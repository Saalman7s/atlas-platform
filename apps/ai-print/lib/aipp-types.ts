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

export type AippOrderSubmit = {
  success: boolean;
  orderId: string;
  jobId: string;
  status: string;
};

export type AippUploadResponse = {
  success: boolean;
  reused: boolean;
  inputFile: {
    id: string;
    mimeType: string;
    sizeBytes: number;
    createdAt: string;
  };
};

export type AippOrderStatus = {
  success: boolean;
  order: {
    id: string;
    status: string;
    externalId: string | null;
    files: Array<{
      id: string;
      type: 'ORIGINAL' | 'PREVIEW' | 'HQ' | 'PRINT_READY';
      key: string;
      mimeType: string;
      downloadUrl: string;
      expirySeconds: number;
    }>;
    jobs: Array<{
      id: string;
      status: string;
      provider: string | null;
      attempts: number;
      error: string | null;
      updatedAt: string;
    }>;
  };
};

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
  isEnabled: boolean;
  createdAt: string;
  updatedAt: string;
};

export type AippTenantDetail = AippTenantRow & {
  providerConfigs: AippProviderConfigRow[];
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
