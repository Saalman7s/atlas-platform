import { chromium, Browser, BrowserContext, Page } from 'playwright';

/** Matches the Python fetchers' UA/headers so scraped sites see the same client. */
export const DEFAULT_USER_AGENT = 'Mozilla/5.0 (X11; Linux x86_64; rv:130.0) Gecko/20100101 Firefox/130.0';

export const DEFAULT_HEADERS: Record<string, string> = {
  'Accept-Language': 'fa-IR,fa;q=0.9,en;q=0.5',
};

export type StoredCookie = {
  name: string;
  value: string;
  domain: string;
  path: string;
};

export type BrowserHarnessOptions = {
  headless?: boolean;
  userAgent?: string;
  extraHeaders?: Record<string, string>;
  /** Cookies to seed the context with (from a SessionStore), if any. */
  cookies?: StoredCookie[];
  timeoutMs?: number;
};

let sharedBrowser: Browser | null = null;

async function getBrowser(): Promise<Browser> {
  if (!sharedBrowser || !sharedBrowser.isConnected()) {
    sharedBrowser = await chromium.launch({ headless: true });
  }
  return sharedBrowser;
}

/** Closes the shared browser instance. Call on worker shutdown. */
export async function closeBrowser(): Promise<void> {
  if (sharedBrowser) {
    await sharedBrowser.close();
    sharedBrowser = null;
  }
}

async function newContext(opts: BrowserHarnessOptions = {}): Promise<BrowserContext> {
  const browser = await getBrowser();
  const context = await browser.newContext({
    userAgent: opts.userAgent ?? DEFAULT_USER_AGENT,
    extraHTTPHeaders: { ...DEFAULT_HEADERS, ...opts.extraHeaders },
  });
  context.setDefaultTimeout(opts.timeoutMs ?? 20_000);
  if (opts.cookies?.length) {
    // `secure: true` is required — Chrome's CDP rejects the *entire* batch
    // ("Invalid cookie fields") if any `__Secure-`/`__Host-`-prefixed cookie
    // (e.g. Google's `__Secure-1PSID`) is added without it. Every caller in
    // this codebase only ever fetches https URLs, so this is safe even for
    // cookies that were originally non-secure.
    await context.addCookies(
      opts.cookies.map((c) => ({ name: c.name, value: c.value, domain: c.domain, path: c.path || '/', secure: true })),
    );
  }
  return context;
}

/**
 * Runs `fn` against a fresh page in a fresh context, then tears both down —
 * the Playwright equivalent of Python's `_get_session()`/one-shot driver
 * usage. Returns whatever `fn` returns.
 */
export async function withPage<T>(fn: (page: Page) => Promise<T>, opts: BrowserHarnessOptions = {}): Promise<T> {
  const context = await newContext(opts);
  try {
    const page = await context.newPage();
    return await fn(page);
  } finally {
    await context.close();
  }
}
