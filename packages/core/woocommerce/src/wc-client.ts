import { basicAuthHeader, HttpError, withTimeoutRetry } from './http';

/** Port of kalapix/wc_api.py's WooCommerceClient. */
export type WooCommerceSiteCredentials = {
  wpUrl: string;
  wcKey: string;
  wcSecret: string;
};

export type WcProduct = {
  id: number;
  sku?: string;
  images?: Array<{ id: number; src?: string }>;
  [key: string]: unknown;
};

export type WcCategory = {
  id: number;
  name: string;
  parent: number;
  slug: string;
  [key: string]: unknown;
};

export class WooCommerceClient {
  private readonly apiUrl: string;
  private readonly authHeader: string;
  private readonly timeoutMs = 60_000;

  constructor(site: WooCommerceSiteCredentials) {
    const baseUrl = site.wpUrl.replace(/\/+$/, '');
    this.apiUrl = `${baseUrl}/wp-json/wc/v3`;
    this.authHeader = basicAuthHeader(site.wcKey, site.wcSecret);
  }

  private buildUrl(endpoint: string, params?: Record<string, string | number>): string {
    const url = new URL(`${this.apiUrl}/${endpoint.replace(/^\/+/, '')}`);
    if (params) {
      for (const [key, value] of Object.entries(params)) {
        url.searchParams.set(key, String(value));
      }
    }
    return url.toString();
  }

  private async get<T>(endpoint: string, params?: Record<string, string | number>): Promise<T> {
    return withTimeoutRetry(async (signal) => {
      const res = await fetch(this.buildUrl(endpoint, params), {
        method: 'GET',
        headers: { Authorization: this.authHeader },
        signal,
      });
      return this.parseResponse<T>(res);
    }, { timeoutMs: this.timeoutMs });
  }

  private async put<T>(endpoint: string, data: unknown): Promise<T> {
    return withTimeoutRetry(async (signal) => {
      const res = await fetch(this.buildUrl(endpoint), {
        method: 'PUT',
        headers: { Authorization: this.authHeader, 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
        signal,
      });
      return this.parseResponse<T>(res);
    }, { timeoutMs: this.timeoutMs });
  }

  private async post<T>(endpoint: string, data: unknown): Promise<T> {
    return withTimeoutRetry(async (signal) => {
      const res = await fetch(this.buildUrl(endpoint), {
        method: 'POST',
        headers: { Authorization: this.authHeader, 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
        signal,
      });
      return this.parseResponse<T>(res);
    }, { timeoutMs: this.timeoutMs });
  }

  private async parseResponse<T>(res: Response): Promise<T> {
    if (!res.ok) {
      const text = await res.text().catch(() => '');
      throw new HttpError(res.status, `WC API error ${res.status}: ${text.slice(0, 200)}`);
    }
    return (await res.json()) as T;
  }

  async testConnection(): Promise<{ ok: boolean; msg: string }> {
    try {
      const data = await this.get<Record<string, unknown>>('system_status');
      const env = (data['environment'] as Record<string, unknown>) ?? {};
      const wcVer = (env['version'] as string) || (env['wc_version'] as string) || (data['version'] as string);
      const wpVer = (env['wp_version'] as string) || '';
      if (wcVer) {
        let msg = `WooCommerce ${wcVer}`;
        if (wpVer) msg += ` | WordPress ${wpVer}`;
        return { ok: true, msg };
      }
      return { ok: true, msg: 'متصل ✓' };
    } catch (e) {
      return { ok: false, msg: e instanceof Error ? e.message : String(e) };
    }
  }

  async getProducts(perPage = 100, page = 1): Promise<WcProduct[]> {
    return this.get<WcProduct[]>('products', { per_page: perPage, page, status: 'publish' });
  }

  async getAllProducts(perPage = 100): Promise<WcProduct[]> {
    const all: WcProduct[] = [];
    let page = 1;
    for (;;) {
      const batch = await this.getProducts(perPage, page);
      if (!batch.length) break;
      all.push(...batch);
      if (batch.length < perPage) break;
      page += 1;
    }
    return all;
  }

  async getProductBySku(sku: string): Promise<WcProduct | null> {
    const results = await this.get<WcProduct[]>('products', { sku, per_page: 1 });
    return results[0] ?? null;
  }

  async getProductIdBySku(sku: string): Promise<number | null> {
    const product = await this.getProductBySku(sku);
    return product?.id ?? null;
  }

  async getProductImageStatus(productId: number): Promise<Array<{ id: number; src?: string }>> {
    const product = await this.get<WcProduct>(`products/${productId}`);
    return product.images ?? [];
  }

  /** image_ids: wp_media_id list — first entry is the featured image. */
  async updateProductImages(productId: number, imageIds: number[]): Promise<WcProduct> {
    const images = imageIds.map((id) => ({ id }));
    return this.put<WcProduct>(`products/${productId}`, { images });
  }

  async getCategories(perPage = 100): Promise<WcCategory[]> {
    const all: WcCategory[] = [];
    let page = 1;
    for (;;) {
      const batch = await this.get<WcCategory[]>('products/categories', {
        per_page: perPage,
        page,
        orderby: 'id',
      });
      if (!batch.length) break;
      all.push(...batch);
      if (batch.length < perPage) break;
      page += 1;
    }
    return all;
  }

  async createCategory(name: string, parent = 0, slug = ''): Promise<WcCategory> {
    const payload: Record<string, unknown> = { name, parent };
    if (slug) payload['slug'] = slug;
    return this.post<WcCategory>('products/categories', payload);
  }

  /** Replaces a product's categories with a single category. */
  async setProductCategory(productId: number, wcCategoryId: number): Promise<WcProduct> {
    return this.put<WcProduct>(`products/${productId}`, { categories: [{ id: wcCategoryId }] });
  }

  /** WooCommerce > Settings > Products > default placeholder image. */
  async setPlaceholderImage(mediaId: number): Promise<unknown> {
    return this.put('settings/products/woocommerce_placeholder_image', { value: String(mediaId) });
  }
}
