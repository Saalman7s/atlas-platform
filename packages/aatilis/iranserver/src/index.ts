/**
 * IranServer Reseller API Client
 *
 * Docs:  https://api.iranserver.com/  (OpenAPI → https://api.iranserver.com/openapi.json)
 * Base:  https://api.reseller.world/v1.5/multi_registrar
 * Auth:  Bearer JWT  (env: IRANSERVER_API_KEY)
 *
 * ⚠️  The server IP must be whitelisted in the IranServer reseller panel.
 * ⚠️  Price values from the API are in Rial (IRR). Divide by 10 to get Toman.
 *
 * Falls back to MockIranServerClient when IRANSERVER_API_KEY is not set.
 */

const DEFAULT_BASE_URL = 'https://api.reseller.world/v1.5/multi_registrar';

// ─── Response types ───────────────────────────────────────────────────────────

export interface DomainCheckResponse {
  available: boolean;
  domain: string;
  /** Price in Rial (IRR). Divide by 10 to get Toman. */
  price?: number;
  tld: string;
  reason?: string;
}

export interface DomainRegisterResponse {
  success: boolean;
  /** IranServer async job tracking ID */
  trackId?: number;
  domain: string;
  message: string;
}

export interface DomainRenewResponse {
  success: boolean;
  trackId?: number;
  domain: string;
  message: string;
}

export interface DomainInfoResponse {
  id?: number;
  domain: string;
  expire_at?: string;
  remaining_days?: number;
  /** 1 = active */
  status?: number;
  dns?: string[];
  updated_at?: string;
  created_at?: string;
}

export interface WHOISResponse {
  domain: string;
  status: string;
  expirationDate?: string;
  registrar?: string;
  nameServers?: string[];
}

export interface TldPrice {
  register: Record<string, { price: number; promotion: number }>;
  renew: Record<string, { price: number; promotion: number }>;
  transfer?: Record<string, { price: number; promotion: number }>;
}

export type PricesResponse = Record<string, TldPrice>;

export interface InquiryJob {
  trackId: number;
  job: string;
  item: string;
  status: 'pending' | 'failed' | 'done';
  payment: 'pending' | 'done' | 'failed';
  data?: Record<string, unknown>;
}

// ─── Real client ──────────────────────────────────────────────────────────────

class IranServerClient {
  private readonly baseUrl: string;
  private readonly token: string;

  constructor(token: string, baseUrl?: string) {
    this.token = token;
    this.baseUrl = (baseUrl ?? DEFAULT_BASE_URL).replace(/\/$/, '');
  }

  private async request<T>(
    method: 'GET' | 'POST' | 'PUT' | 'DELETE',
    path: string,
    body?: unknown,
  ): Promise<T> {
    const url = `${this.baseUrl}${path}`;
    const res = await fetch(url, {
      method,
      headers: {
        Authorization: `Bearer ${this.token}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });

    const text = await res.text();
    let data: unknown;
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }

    if (!res.ok) {
      const errMsg =
        (data as any)?.error?.message ??
        (data as any)?.message ??
        `HTTP ${res.status}`;
      throw new Error(`IranServer API error: ${errMsg}`);
    }

    return data as T;
  }

  // ── Check availability ───────────────────────────────────────────────────

  /**
   * POST /domain/{domain}/check
   * Response: empty array `[]` = available; non-empty / object = unavailable.
   */
  async checkAvailability(domain: string): Promise<DomainCheckResponse> {
    const tld = domain.split('.').pop() ?? '';
    const data = await this.request<unknown>(
      'POST',
      `/domain/${encodeURIComponent(domain.toLowerCase())}/check`,
      {},
    );

    const isAvailable = Array.isArray(data) && data.length === 0;

    if (!isAvailable) {
      const reason =
        (data as any)?.message ??
        (Array.isArray(data) ? String((data as any)[0]?.message ?? '') : '');
      return { available: false, domain, tld, reason };
    }

    // Fetch 1-year register price for this TLD
    let price: number | undefined;
    try {
      const prices = await this.getPrices();
      const tldPrices = prices[tld];
      price =
        tldPrices?.register?.['1']?.promotion ??
        tldPrices?.register?.['1']?.price;
    } catch {
      // Price not critical
    }

    return { available: true, domain, tld, price };
  }

  // ── Prices ────────────────────────────────────────────────────────────────

  /** GET /final/prices — all TLDs, values in Rial */
  async getPrices(): Promise<PricesResponse> {
    return this.request<PricesResponse>('GET', '/final/prices');
  }

  // ── Domain info ───────────────────────────────────────────────────────────

  /** GET /domain/{domain}/info */
  async getDomainInfo(domain: string): Promise<DomainInfoResponse> {
    return this.request<DomainInfoResponse>(
      'GET',
      `/domain/${encodeURIComponent(domain.toLowerCase())}/info`,
    );
  }

  // ── Register domain ───────────────────────────────────────────────────────

  /**
   * POST /domain/register
   *
   * Required: domain, period (1–10), dnsList, contact.
   * holder / billing / admin / tech are optional contact codes (e.g. "CCOM-132455").
   * If you don't have contacts yet, pass empty arrays/objects — IranServer
   * will use reseller defaults for supported TLDs.
   */
  async registerDomain(
    domain: string,
    years: number = 1,
    options?: {
      dnsList?: string[];
      contact?: Record<string, unknown>[];
      holder?: string;
      billing?: string;
      admin?: string;
      tech?: string;
    },
  ): Promise<DomainRegisterResponse> {
    const body: Record<string, unknown> = {
      domain: domain.toLowerCase(),
      period: years,
      confirmPrice: true,
      dnsList: options?.dnsList ?? ['ns1.iranserver.com', 'ns2.iranserver.com'],
      contact: options?.contact ?? [{}, {}],
    };
    if (options?.holder) body.holder = options.holder;
    if (options?.billing) body.billing = options.billing;
    if (options?.admin) body.admin = options.admin;
    if (options?.tech) body.tech = options.tech;

    try {
      const data = await this.request<{ trackId?: number; status?: string }>(
        'POST',
        '/domain/register',
        body,
      );
      return {
        success: true,
        trackId: data.trackId,
        domain,
        message: `Registration job queued (trackId: ${data.trackId})`,
      };
    } catch (err: any) {
      return { success: false, domain, message: err.message ?? 'Registration failed' };
    }
  }

  // ── Renew domain ──────────────────────────────────────────────────────────

  /** PUT /domain/{domain}/renew */
  async renewDomain(domain: string, years: number = 1): Promise<DomainRenewResponse> {
    try {
      const data = await this.request<{ trackId?: number }>(
        'PUT',
        `/domain/${encodeURIComponent(domain.toLowerCase())}/renew`,
        { period: years, confirmPrice: true },
      );
      return {
        success: true,
        trackId: data.trackId,
        domain,
        message: `Renewal job queued (trackId: ${data.trackId})`,
      };
    } catch (err: any) {
      return { success: false, domain, message: err.message ?? 'Renewal failed' };
    }
  }

  // ── Job inquiry ───────────────────────────────────────────────────────────

  /** GET /manage/inquiry/{trackId} — check async job status */
  async getJobStatus(trackId: number): Promise<InquiryJob[]> {
    const data = await this.request<{ data: InquiryJob[] }>(
      'GET',
      `/manage/inquiry/${trackId}`,
    );
    return data.data ?? [];
  }

  // ── WHOIS helper ──────────────────────────────────────────────────────────

  async getWHOIS(domain: string): Promise<WHOISResponse> {
    try {
      const info = await this.getDomainInfo(domain);
      return {
        domain,
        status: info.status === 1 ? 'active' : String(info.status ?? 'unknown'),
        expirationDate: info.expire_at,
        nameServers: info.dns,
      };
    } catch {
      return { domain, status: 'error' };
    }
  }
}

// ─── Mock client (dev / no credentials) ─────────────────────────────────────

class MockIranServerClient {
  async checkAvailability(domain: string): Promise<DomainCheckResponse> {
    return { available: true, domain, price: 1800000, tld: domain.split('.').pop()! };
  }

  async getPrices(): Promise<PricesResponse> {
    return {
      ir: {
        register: {
          '1': { price: 1800000, promotion: 1800000 },
          '2': { price: 3600000, promotion: 3600000 },
        },
        renew: { '1': { price: 1800000, promotion: 1800000 } },
      },
      com: {
        register: {
          '1': { price: 2120000, promotion: 2120000 },
          '2': { price: 4240000, promotion: 4240000 },
        },
        renew: { '1': { price: 2202500, promotion: 2202500 } },
      },
    };
  }

  async getDomainInfo(domain: string): Promise<DomainInfoResponse> {
    return { domain, status: 1, expire_at: '2027-01-01', remaining_days: 365 };
  }

  async registerDomain(domain: string, _years = 1): Promise<DomainRegisterResponse> {
    return { success: true, trackId: 9999, domain, message: 'Mock registration (no API key)' };
  }

  async renewDomain(domain: string, _years = 1): Promise<DomainRenewResponse> {
    return { success: true, trackId: 9999, domain, message: 'Mock renewal (no API key)' };
  }

  async getJobStatus(_trackId: number): Promise<InquiryJob[]> {
    return [];
  }

  async getWHOIS(domain: string): Promise<WHOISResponse> {
    return { domain, status: 'mock', expirationDate: '2027-01-01' };
  }
}

// ─── Factory & export ─────────────────────────────────────────────────────────

function createClient(): IranServerClient | MockIranServerClient {
  const token = process.env.IRANSERVER_API_KEY;
  const baseUrl = process.env.IRANSERVER_API_URL;

  if (!token) {
    if (process.env.NODE_ENV !== 'production') {
      console.warn('[IranServer] IRANSERVER_API_KEY not set — using mock client');
    }
    return new MockIranServerClient();
  }

  return new IranServerClient(token, baseUrl);
}

export const iranServerClient = createClient();
