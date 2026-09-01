/**
 * ArvanCloud CDN API v4.0 client
 *
 * Confirmed by real testing (see docs/onboarding-uzify/architecture/
 * ARVANCLOUD_INTEGRATION.md): base URL is `https://napi.arvancloud.ir/cdn/4.0`
 * (NOT the docs domain), auth header is `Authorization: Apikey <token>`.
 *
 * Only wraps the endpoints this app actually calls for the custom-domain →
 * CDN → WordPress-site connection flow (domain registration, DNS records,
 * caching, DDoS, SSL). Not a general-purpose ArvanCloud SDK.
 */

const BASE_URL = 'https://napi.arvancloud.ir/cdn/4.0';

export class ArvanCloudApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly body?: unknown,
  ) {
    super(message);
    this.name = 'ArvanCloudApiError';
  }
}

function getToken(): string {
  const token = process.env.ARVANCLOUD_API_TOKEN;
  if (!token) {
    throw new Error('ARVANCLOUD_API_TOKEN env var is not set');
  }
  return token;
}

async function request<T>(
  method: string,
  path: string,
  body?: unknown,
): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers: {
      Authorization: `Apikey ${getToken()}`,
      'Content-Type': 'application/json',
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const text = await res.text();
  const parsed = text ? JSON.parse(text) : undefined;

  if (!res.ok) {
    throw new ArvanCloudApiError(
      `ArvanCloud API ${method} ${path} failed: ${res.status}`,
      res.status,
      parsed,
    );
  }

  return parsed as T;
}

// ─── Types ──────────────────────────────────────────────────────────────────

export interface ArvanDomain {
  id: string;
  domain: string;
  status: string; // "active" | ...
  dns_cloud: boolean;
  plan_level: number;
  ns_keys: string[];
  current_ns: string[];
  type: 'full' | 'partial';
}

export interface ArvanDnsRecordValue {
  ip?: string;
  host?: string;
  text?: string;
  [key: string]: unknown;
}

export interface ArvanDnsRecord {
  id: string;
  type: string;
  name: string;
  value: ArvanDnsRecordValue | ArvanDnsRecordValue[];
  ttl: number;
  cloud: boolean;
}

export interface ArvanCachingSettings {
  cache_status?: 'off' | 'uri' | 'query_string';
  cache_page_200?: string;
  cache_page_any?: string;
  cache_browser?: string; // e.g. "default" | "0s" | "30d"
}

export interface ArvanDdosSettings {
  protection_mode?: 'off' | 'cookie' | 'javascript' | 'captcha';
}

export interface ArvanSslSettings {
  certificate_mode?: 'managed' | string;
  ssl_status?: boolean;
  https_redirect?: boolean;
  hsts_status?: boolean;
}

// ─── Domain registration / status ──────────────────────────────────────────

export function createCdnDomain(
  domain: string,
  opts: { domainType?: 'full' | 'partial'; planLevel?: number } = {},
): Promise<{ data: ArvanDomain }> {
  return request('POST', '/domains/dns-service', {
    domain,
    domain_type: opts.domainType ?? 'full',
    plan_level: opts.planLevel ?? 0,
    import_dns_records: true,
  });
}

export function getDomain(domain: string): Promise<{ data: ArvanDomain }> {
  return request('GET', `/domains/${encodeURIComponent(domain)}`);
}

export function checkNsKeys(
  domain: string,
): Promise<{ data: { ns_status: boolean; ns_domain?: string[]; is_quorum?: boolean } }> {
  return request('GET', `/domains/${encodeURIComponent(domain)}/ns-keys/check`);
}

export function deleteCdnDomain(domain: string): Promise<void> {
  return request('DELETE', `/domains/${encodeURIComponent(domain)}`);
}

// ─── DNS records ────────────────────────────────────────────────────────────

export function listDnsRecords(
  domain: string,
): Promise<{ data: ArvanDnsRecord[] }> {
  return request('GET', `/domains/${encodeURIComponent(domain)}/dns-records`);
}

export function createDnsRecord(
  domain: string,
  record: {
    type: string;
    name: string;
    value: ArvanDnsRecordValue | ArvanDnsRecordValue[];
    ttl?: number;
    cloud?: boolean;
  },
): Promise<{ data: ArvanDnsRecord }> {
  return request('POST', `/domains/${encodeURIComponent(domain)}/dns-records`, record);
}

/**
 * PUT replaces the whole record — ArvanCloud's API redirects (302, infinite
 * loop under `fetch`'s follow-redirects default) on a partial body missing
 * `type`/`name`, confirmed by live testing. Always send the full record.
 */
export function updateDnsRecord(
  domain: string,
  recordId: string,
  record: {
    type: string;
    name: string;
    value: ArvanDnsRecordValue | ArvanDnsRecordValue[];
    ttl: number;
    cloud: boolean;
  },
): Promise<{ data: ArvanDnsRecord }> {
  return request(
    'PUT',
    `/domains/${encodeURIComponent(domain)}/dns-records/${recordId}`,
    record,
  );
}

export function setDnsRecordCloud(
  domain: string,
  recordId: string,
  cloud: boolean,
): Promise<{ data: ArvanDnsRecord }> {
  return request(
    'PUT',
    `/domains/${encodeURIComponent(domain)}/dns-records/${recordId}/cloud`,
    { cloud },
  );
}

export function deleteDnsRecord(domain: string, recordId: string): Promise<void> {
  return request(
    'DELETE',
    `/domains/${encodeURIComponent(domain)}/dns-records/${recordId}`,
  );
}

// ─── Caching ────────────────────────────────────────────────────────────────

export function getCaching(
  domain: string,
): Promise<{ data: ArvanCachingSettings }> {
  return request('GET', `/domains/${encodeURIComponent(domain)}/caching`);
}

export function updateCaching(
  domain: string,
  settings: ArvanCachingSettings,
): Promise<{ data: ArvanCachingSettings }> {
  return request('PATCH', `/domains/${encodeURIComponent(domain)}/caching`, settings);
}

export function purgeCache(
  domain: string,
  opts: { purge?: 'all' | 'individual' | 'tags'; purgeUrls?: string[] } = {},
): Promise<void> {
  return request('POST', `/domains/${encodeURIComponent(domain)}/caching/purge`, {
    purge: opts.purge ?? 'all',
    purge_urls: opts.purgeUrls ?? [],
  });
}

// ─── DDoS protection ────────────────────────────────────────────────────────

export function getDdosSettings(
  domain: string,
): Promise<{ data: ArvanDdosSettings }> {
  return request('GET', `/domains/${encodeURIComponent(domain)}/ddos/settings`);
}

export function updateDdosSettings(
  domain: string,
  settings: ArvanDdosSettings,
): Promise<{ data: ArvanDdosSettings }> {
  return request('PATCH', `/domains/${encodeURIComponent(domain)}/ddos/settings`, settings);
}

// ─── SSL/TLS ────────────────────────────────────────────────────────────────

export function getSsl(domain: string): Promise<{ data: ArvanSslSettings }> {
  return request('GET', `/domains/${encodeURIComponent(domain)}/ssl`);
}

export function updateSsl(
  domain: string,
  settings: ArvanSslSettings,
): Promise<{ data: ArvanSslSettings }> {
  return request('PATCH', `/domains/${encodeURIComponent(domain)}/ssl`, settings);
}

export function isArvanCloudConfigured(): boolean {
  return !!process.env.ARVANCLOUD_API_TOKEN;
}
