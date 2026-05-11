/**
 * aaPanel API Client - v2
 *
 * Auth: md5(timestamp + md5(apiKey))
 * Base: /v2/data  →  سایت‌های معمولی + WP
 *       /v2/site  →  عملیات روی سایت‌های WP
 */

import crypto from 'crypto';
import https from 'https';
import { IncomingMessage } from 'http';

// ─── HTTPS Agent (self-signed safe, فقط برای aaPanel) ─────────────────────────

const aaPanelAgent = new https.Agent({ rejectUnauthorized: false });

// ═══════════════════════════════════════════════════════════════════════════════
// Types - v2 API
// ═══════════════════════════════════════════════════════════════════════════════

export interface AaPanelConfig {
  baseUrl: string; // e.g. "https://1.2.3.4:10156"
  apiKey: string;  // از Settings > API
}

// ── v2 wrapper ──────────────────────────────────────────────────────────────

export interface V2Response<T> {
  status: number;    // 0 = success
  timestamp: number;
  message: T;
}

// ── SSL می‌تواند عدد (-1) یا object باشد ────────────────────────────────────

export type AaPanelSSL =
  | number
  | {
      issuer: string;
      notAfter: string;
      notBefore: string;
      dns: string[];
      subject: string;
      endtime: number;
    };

// ── سایت معمولی (PHP / WP) از /v2/data?action=getData ───────────────────────

export interface AaPanelSite {
  id: number;
  name: string;         // domain
  path: string;
  status: string;       // "1" = active
  ps: string;           // remark
  addtime: string;
  edate: string;
  php_version: string;
  project_type: string; // "PHP" | "WP" | "WP2" | ...
  ssl: AaPanelSSL;      // -1 یا object
  site_ssl: number | AaPanelSSL;
  domain: number;       // تعداد domain ها
  backup_count: number;
  last_backup_time: string;
  quota: {
    used: number;
    size: number;
  };
}

export interface AaPanelSiteListMessage {
  data: AaPanelSite[];
  page: string;
  where: string;
}

// ── سایت WordPress از /v2/data?action=get_wp_site_list ──────────────────────
// ساختار واقعی پاسخ API (بر اساس تست curl)

export interface AaPanelWpSite {
  id: number;
  name: string;       // domain
  path: string;
  wp_version: string;
  php_version: string;
  status: string;     // "1" = active
  ssl: AaPanelSSL;    // می‌تواند -1 یا object SSL باشد
  site_ssl: number | AaPanelSSL;
  addtime: string;
  maintenance: boolean;
  cache_status: boolean;
  login_url: string;
  project_type: string; // "WP2"
  ps: string;
  service_type: string;
}

export interface AaPanelWpSiteListMessage {
  data: AaPanelWpSite[];
  total: number; // ✅ API واقعی total برمی‌گردونه نه page
}

// ── دیتابیس از /v2/data?action=getData&table=databases ──────────────────────

export interface AaPanelDatabase {
  id: number;
  sid: number;
  pid: number;
  name: string;       // نام دیتابیس (e.g. "sql_aatilis_ir")
  username: string;   // نام کاربری MySQL
  password: string;   // پسورد MySQL
  accept: string;     // "127.0.0.1"
  ps: string;         // نام سایت مرتبط (e.g. "aatilis.ir")
  addtime: string;
  db_type: number;    // 0 = MySQL
}

export interface AaPanelDatabaseListMessage {
  data: AaPanelDatabase[];
  page: string;
  where: string;
}

// ── تنظیمات WordPress (/v2/site?action=get_wp_configurations) ───────────────

export interface WpConfigurations {
  local_version: string;
  latest_version: string;
  can_upgrade: boolean;
  language: string;
  login_url: string;
  site_url: string;
  cache_enabled: boolean;
  admin_user: string;
  admin_email: string;
  whl_enabled: boolean;
  whl_page: string;
  whl_redirect_admin: string;
  wp_title: string;
  wp_home: string;
  site_type: string;
  maintenance: boolean;
}

// ── پلاگین‌ها (/v2/site?action=wp_installed_plugins) ─────────────────────────

export interface WpPlugin {
  name: string;
  version: string;
  latest_version: string;
  can_update: boolean;
  title: string;
  description: string;
  author: string;
  author_uri: string;
  plugin_uri: string;
  is_plugin_activate: boolean;
  plugin_file: string;
  auto_update: boolean;
}

// ── قالب‌ها (/v2/site?action=wp_installed_themes) ────────────────────────────

export interface WpTheme {
  stylesheet: string;
  name: string;
  version: string;
  latest_version: string;
  can_update: boolean;
  title: string;
  description: string;
  author: string;
  author_uri: string;
  theme_uri: string;
  is_theme_activate: boolean;
  auto_update: boolean;
}

// ── SSL (/v2/site?action=GetSSL) ─────────────────────────────────────────────

export interface WpSSLInfo {
  status: boolean;
  enddate: string;
  startdate: string;
  issuer: string;
  subject: string;
}

// ── PHP Version (/v2/site?action=GetPHPVersion) ──────────────────────────────

export interface WpPhpVersion {
  version: string;
  versions: string[]; // لیست نسخه‌های موجود
}

// ── نتیجه عملیات ساده (purge cache و ...) ────────────────────────────────────

export interface WpOperationResult {
  status: number;
  message: string;
}

// ── Helper: تشخیص اینکه SSL فعال است یا نه ──────────────────────────────────

export function isSslActive(ssl: AaPanelSSL): boolean {
  if (typeof ssl === 'number') return ssl > 0;
  return typeof ssl === 'object' && ssl !== null;
}

export function getSslExpiry(ssl: AaPanelSSL): string | null {
  if (typeof ssl === 'object' && ssl !== null && 'notAfter' in ssl) {
    return ssl.notAfter;
  }
  return null;
}

// ═══════════════════════════════════════════════════════════════════════════════
// Auth
// ═══════════════════════════════════════════════════════════════════════════════

function buildAuthData(apiKey: string): Record<string, string> {
  const timestamp = Math.floor(Date.now() / 1000).toString();
  const md5Key = crypto.createHash('md5').update(apiKey).digest('hex');
  const token = crypto.createHash('md5').update(timestamp + md5Key).digest('hex');
  return { request_token: token, request_time: timestamp };
}

// ═══════════════════════════════════════════════════════════════════════════════
// HTTPS helpers
// ═══════════════════════════════════════════════════════════════════════════════

function httpsPost(
  url: string,
  body: string,
  agent: https.Agent,
  timeoutMs: number,
): Promise<string> {
  return new Promise((resolve, reject) => {
    const parsed = new URL(url);

    const req = https.request(
      {
        hostname: parsed.hostname,
        port: parsed.port || 443,
        path: parsed.pathname + parsed.search,
        method: 'POST',
        agent,
        timeout: timeoutMs,
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'Content-Length': Buffer.byteLength(body),
        },
      },
      (res: IncomingMessage) => {
        let data = '';
        res.on('data', (chunk: Buffer) => { data += chunk.toString(); });
        res.on('end', () => {
          if (res.statusCode && res.statusCode >= 400) {
            reject(new Error(`aaPanel HTTP ${res.statusCode}: ${res.statusMessage}`));
          } else {
            resolve(data);
          }
        });
      },
    );

    req.on('error', reject);
    req.on('timeout', () => {
      req.destroy();
      reject(new Error(`aaPanel timeout after ${timeoutMs}ms`));
    });

    req.write(body);
    req.end();
  });
}

function httpsGet(
  url: string,
  agent: https.Agent,
  timeoutMs: number,
): Promise<string> {
  return new Promise((resolve, reject) => {
    const parsed = new URL(url);

    const req = https.request(
      {
        hostname: parsed.hostname,
        port: parsed.port || 443,
        path: parsed.pathname + parsed.search,
        method: 'GET',
        agent,
        timeout: timeoutMs,
      },
      (res: IncomingMessage) => {
        let data = '';
        res.on('data', (chunk: Buffer) => { data += chunk.toString(); });
        res.on('end', () => {
          if (res.statusCode && res.statusCode >= 400) {
            reject(new Error(`aaPanel HTTP ${res.statusCode}: ${res.statusMessage}`));
          } else {
            resolve(data);
          }
        });
      },
    );

    req.on('error', reject);
    req.on('timeout', () => {
      req.destroy();
      reject(new Error(`aaPanel GET timeout after ${timeoutMs}ms`));
    });

    req.end();
  });
}

// ═══════════════════════════════════════════════════════════════════════════════
// Client Class
// ═══════════════════════════════════════════════════════════════════════════════

export class AaPanelClient {
  private readonly baseUrl: string;
  private readonly apiKey: string;
  private readonly timeout: number;

  constructor(config: AaPanelConfig, timeoutMs = 15_000) {
    this.baseUrl = config.baseUrl.replace(/\/$/, '');
    this.apiKey = config.apiKey;
    this.timeout = timeoutMs;
  }

  // ─── Core request methods ──────────────────────────────────────────────────

  private async post<T>(
    endpoint: string,
    params: Record<string, string | number> = {},
  ): Promise<T> {
    const authData = buildAuthData(this.apiKey);
    const body = new URLSearchParams({
      ...authData,
      ...Object.fromEntries(
        Object.entries(params).map(([k, v]) => [k, String(v)]),
      ),
    }).toString();

    const url = `${this.baseUrl}${endpoint}`;
    const rawJson = await this.rawRequest('POST', url, body);
    return this.parseJson<T>(rawJson, endpoint);
  }

  private async get<T>(
    endpoint: string,
    params: Record<string, string | number> = {},
  ): Promise<T> {
    const authData = buildAuthData(this.apiKey);
    const qs = new URLSearchParams({
      ...authData,
      ...Object.fromEntries(
        Object.entries(params).map(([k, v]) => [k, String(v)]),
      ),
    }).toString();

    const url = `${this.baseUrl}${endpoint}?${qs}`;
    const rawJson = await this.rawRequest('GET', url, null);
    return this.parseJson<T>(rawJson, endpoint);
  }

  private async rawRequest(
    method: 'GET' | 'POST',
    url: string,
    body: string | null,
  ): Promise<string> {
    try {
      if (url.startsWith('https')) {
        return method === 'POST'
          ? await httpsPost(url, body!, aaPanelAgent, this.timeout)
          : await httpsGet(url, aaPanelAgent, this.timeout);
      }

      // HTTP fallback
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), this.timeout);
      try {
        const res = await fetch(url, {
          method,
          headers: body
            ? { 'Content-Type': 'application/x-www-form-urlencoded' }
            : {},
          body: body ?? undefined,
          signal: controller.signal,
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}: ${res.statusText}`);
        return await res.text();
      } finally {
        clearTimeout(timer);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      throw new Error(`aaPanel request failed: ${msg}`);
    }
  }

  private parseJson<T>(raw: string, endpoint: string): T {
    try {
      return JSON.parse(raw) as T;
    } catch {
      throw new Error(
        `aaPanel invalid JSON from ${endpoint}: ${raw.slice(0, 200)}`,
      );
    }
  }

  /**
   * بررسی status در v2 response
   * status=0 → موفق
   * سایر مقادیر → خطا
   */
  private unwrap<T>(res: V2Response<T>, endpoint: string): T {
    if (res.status !== 0) {
      throw new Error(
        `aaPanel API error at ${endpoint}: status=${res.status}, message=${JSON.stringify(res.message)}`,
      );
    }
    return res.message;
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // /v2/data — سایت‌های معمولی (PHP/WP همه با هم)
  // ═══════════════════════════════════════════════════════════════════════════

  /**
   * لیست تمام سایت‌ها (PHP + WP) از /v2/data
   * شامل سایت‌هایی با project_type = "PHP", "WP", "WP2"
   */
  async getSites(page = 1, pageSize = 100): Promise<AaPanelSite[]> {
    const res = await this.post<V2Response<AaPanelSiteListMessage>>('/v2/data', {
      action: 'getData',
      table: 'sites',
      limit: pageSize,
      p: page,
      search: '',
      order: 'id desc',
      type: '-1',
    });
    const msg = this.unwrap(res, '/v2/data?action=getData');
    return msg.data ?? [];
  }

  /**
   * تمام سایت‌ها با pagination خودکار
   */
  async getAllSites(): Promise<AaPanelSite[]> {
    const pageSize = 100;
    let page = 1;
    const allSites: AaPanelSite[] = [];

    while (true) {
      const sites = await this.getSites(page, pageSize);
      allSites.push(...sites);
      if (sites.length < pageSize) break;
      page++;
    }

    return allSites;
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // /v2/data — سایت‌های WordPress (WP Toolkit)
  // ═══════════════════════════════════════════════════════════════════════════

  /**
   * لیست سایت‌های WordPress از WP Toolkit
   * این endpoint اطلاعات غنی‌تری مانند wp_version, cache_status, login_url دارد
   */
  async getWpSites(page = 1, pageSize = 100): Promise<AaPanelWpSite[]> {
    const res = await this.post<V2Response<AaPanelWpSiteListMessage>>('/v2/data', {
      action: 'get_wp_site_list',
      p: page,
      limit: pageSize,
    });
    const msg = this.unwrap(res, '/v2/data?action=get_wp_site_list');
    return msg.data ?? [];
  }

  /**
   * تمام سایت‌های WP با pagination خودکار
   * از total برای تشخیص پایان pagination استفاده می‌کند
   */
  async getAllWpSites(): Promise<AaPanelWpSite[]> {
    const pageSize = 100;
    let page = 1;
    const allSites: AaPanelWpSite[] = [];

    while (true) {
      const res = await this.post<V2Response<AaPanelWpSiteListMessage>>('/v2/data', {
        action: 'get_wp_site_list',
        p: page,
        limit: pageSize,
      });
      const msg = this.unwrap(res, '/v2/data?action=get_wp_site_list');
      const sites = msg.data ?? [];
      allSites.push(...sites);

      // اگر تعداد برگشتی کمتر از pageSize بود یا به total رسیدیم، متوقف شو
      if (sites.length < pageSize || allSites.length >= (msg.total ?? 0)) break;
      page++;
    }

    return allSites;
  }

  /**
   * دریافت لیست دیتابیس‌های MySQL از aaPanel
   * table=databases&p=1&limit=20&search=
   */
  async getDatabases(page = 1, pageSize = 100): Promise<AaPanelDatabase[]> {
    const res = await this.post<V2Response<AaPanelDatabaseListMessage>>('/v2/data', {
      action: 'getData',
      table: 'databases',
      p: page,
      limit: pageSize,
      search: '',
    });
    const msg = this.unwrap(res, '/v2/data?action=getData&table=databases');
    return (msg.data ?? []).filter((db) => db.db_type === 0);
  }

  /**
   * دریافت تمام دیتابیس‌های MySQL با pagination خودکار
   */
  async getAllDatabases(): Promise<AaPanelDatabase[]> {
    const pageSize = 100;
    let page = 1;
    const all: AaPanelDatabase[] = [];
    while (true) {
      const batch = await this.getDatabases(page, pageSize);
      all.push(...batch);
      if (batch.length < pageSize) break;
      page++;
    }
    return all;
  }

  /**
   * دریافت پسورد root MySQL از aaPanel
   * table=config&key=mysql_root&id=1
   */
  async getMysqlRootPassword(): Promise<string> {
    const res = await this.post<V2Response<{ result: string }>>('/v2/data', {
      action: 'getKey',
      table: 'config',
      key: 'mysql_root',
      id: '1',
    });
    const msg = this.unwrap(res, '/v2/data?action=getKey&table=config&key=mysql_root');
    return msg.result;
  }

    // ═══════════════════════════════════════════════════════════════════════════
  // /v2/site — عملیات روی سایت‌های WordPress
  // (s_id = id از get_wp_site_list)
  // ═══════════════════════════════════════════════════════════════════════════

  async getWpConfigurations(siteId: number): Promise<WpConfigurations> {
    const res = await this.post<V2Response<WpConfigurations>>('/v2/site', {
      action: 'get_wp_configurations',
      s_id: siteId,
    });
    return this.unwrap(res, `/v2/site?action=get_wp_configurations&s_id=${siteId}`);
  }

  async getInstalledPlugins(siteId: number): Promise<WpPlugin[]> {
    const res = await this.post<V2Response<WpPlugin[]>>('/v2/site', {
      action: 'wp_installed_plugins',
      s_id: siteId,
    });
    return this.unwrap(res, `/v2/site?action=wp_installed_plugins&s_id=${siteId}`);
  }

  async getInstalledThemes(siteId: number): Promise<WpTheme[]> {
    const res = await this.post<V2Response<WpTheme[]>>('/v2/site', {
      action: 'wp_installed_themes',
      s_id: siteId,
    });
    return this.unwrap(res, `/v2/site?action=wp_installed_themes&s_id=${siteId}`);
  }

  async getSslInfo(siteId: number): Promise<WpSSLInfo | null> {
    try {
      const res = await this.post<V2Response<WpSSLInfo>>('/v2/site', {
        action: 'GetSSL',
        s_id: siteId,
      });
      return this.unwrap(res, `/v2/site?action=GetSSL&s_id=${siteId}`);
    } catch {
      return null;
    }
  }

  async getPhpVersion(siteId: number): Promise<WpPhpVersion> {
    const res = await this.post<V2Response<WpPhpVersion>>('/v2/site', {
      action: 'GetPHPVersion',
      s_id: siteId,
    });
    return this.unwrap(res, `/v2/site?action=GetPHPVersion&s_id=${siteId}`);
  }

  async setPhpVersion(siteId: number, phpVersion: string): Promise<void> {
    const res = await this.post<V2Response<string>>('/v2/site', {
      action: 'SetPHPVersion',
      s_id: siteId,
      php_version: phpVersion,
    });
    this.unwrap(res, `/v2/site?action=SetPHPVersion&s_id=${siteId}`);
  }

  async purgeCache(siteId: number): Promise<void> {
    const res = await this.post<V2Response<string>>('/v2/site', {
      action: 'purge_all_cache',
      s_id: siteId,
    });
    this.unwrap(res, `/v2/site?action=purge_all_cache&s_id=${siteId}`);
  }

  async setPluginStatus(
    siteId: number,
    pluginFile: string,
    active: boolean,
  ): Promise<void> {
    const res = await this.post<V2Response<string>>('/v2/site', {
      action: 'set_plugin_status',
      s_id: siteId,
      plugin_file: pluginFile,
      status: active ? 1 : 0,
    });
    this.unwrap(res, `/v2/site?action=set_plugin_status&s_id=${siteId}`);
  }

  async updatePlugin(siteId: number, pluginFile: string): Promise<void> {
    const res = await this.post<V2Response<string>>('/v2/site', {
      action: 'update_plugin',
      s_id: siteId,
      plugin_file: pluginFile,
    });
    this.unwrap(res, `/v2/site?action=update_plugin&s_id=${siteId}`);
  }

  async setThemeStatus(
    siteId: number,
    stylesheet: string,
    active: boolean,
  ): Promise<void> {
    const res = await this.post<V2Response<string>>('/v2/site', {
      action: 'set_theme_status',
      s_id: siteId,
      stylesheet,
      status: active ? 1 : 0,
    });
    this.unwrap(res, `/v2/site?action=set_theme_status&s_id=${siteId}`);
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // Utilities
  // ═══════════════════════════════════════════════════════════════════════════

  async ping(): Promise<boolean> {
    try {
      await this.getSites(1, 1);
      return true;
    } catch {
      return false;
    }
  }

  getWwwRoot(): string {
    return process.env.AAPANEL_WWWROOT ?? '/www/wwwroot';
  }
}

// ═══════════════════════════════════════════════════════════════════════════════
// Singleton
// ═══════════════════════════════════════════════════════════════════════════════

let _client: AaPanelClient | null = null;

export function getAaPanelClient(): AaPanelClient {
  if (_client) return _client;

  const baseUrl = process.env.AAPANEL_URL;
  const apiKey = process.env.AAPANEL_API_KEY;

  if (!baseUrl || !apiKey) {
    throw new Error(
      'aaPanel not configured. Set AAPANEL_URL and AAPANEL_API_KEY in .env',
    );
  }

  _client = new AaPanelClient({ baseUrl, apiKey });
  return _client;
}

export function isAaPanelConfigured(): boolean {
  return Boolean(process.env.AAPANEL_URL && process.env.AAPANEL_API_KEY);
}

export function _resetAaPanelClient(): void {
  _client = null;
}
