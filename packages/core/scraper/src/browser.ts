// playwright است peerDependency، پس در نصب تولیدیِ پرون‌شده حاضر نیست مگر
// مصرف‌کننده خودش اعلامش کند. worker داردش (بیس‌ایمیج playwright)، ولی
// kalapix-api ندارد — و api فقط توابع خالصِ source-domain-trust را از این بسته
// می‌خواهد. با require سطح‌بالا، ایمپورت آن سه تابع کل playwright را می‌کشید و
// api با MODULE_NOT_FOUND بالا نمی‌آمد.
//
// تایپ‌ها با `import type` می‌آیند (در کامپایل پاک می‌شوند) و `chromium` تنبل
// بارگذاری می‌شود — فقط وقتی واقعاً مرورگری باز می‌شود، که کار worker است.
import type { Browser, BrowserContext, Page } from 'playwright';

async function loadChromium() {
  const { chromium } = await import('playwright');
  return chromium;
}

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
    // `--disable-blink-features=AutomationControlled` removes the most
    // visible CDP automation signal Chromium otherwise exposes (checked by
    // Google's own bot-detection, confirmed live: a stock headless launch
    // reports navigator.webdriver=true, an empty plugins list, and a
    // SwiftShader/software WebGL renderer — see STEALTH_INIT_SCRIPT below
    // for the rest of what this fixes).
    const chromium = await loadChromium();
    sharedBrowser = await chromium.launch({
      headless: true,
      args: ['--disable-blink-features=AutomationControlled'],
    });
  }
  return sharedBrowser;
}

/**
 * Patches the most common headless/automation tells that a stock
 * `chromium.launch({ headless: true })` leaves detectable — the same class
 * of fixes `puppeteer-extra-plugin-stealth` applies. Not a CAPTCHA bypass:
 * this only reduces false-positive bot flags *before* any challenge is
 * shown; a real CAPTCHA, once presented, is still never solved
 * automatically (see discovery.ts's `waitForCaptchaResolution`).
 */
const STEALTH_INIT_SCRIPT = `
  Object.defineProperty(navigator, 'webdriver', { get: () => undefined });
  Object.defineProperty(navigator, 'plugins', { get: () => [1, 2, 3, 4, 5].map(() => ({})) });
  Object.defineProperty(navigator, 'languages', { get: () => ['fa-IR', 'fa', 'en-US', 'en'] });
  if (!window.chrome) { window.chrome = { runtime: {} }; }
  const originalQuery = window.navigator.permissions.query.bind(window.navigator.permissions);
  window.navigator.permissions.query = (parameters) => (
    parameters && parameters.name === 'notifications'
      ? Promise.resolve({ state: Notification.permission })
      : originalQuery(parameters)
  );
  const getParameter = WebGLRenderingContext.prototype.getParameter;
  WebGLRenderingContext.prototype.getParameter = function (parameter) {
    if (parameter === 37445) return 'Intel Inc.';
    if (parameter === 37446) return 'Intel Iris OpenGL Engine';
    return getParameter.apply(this, [parameter]);
  };
`;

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
    // مسیر درست برای navigator.language(s) در کروم — بازنویسی مستقیم
    // navigator.languages در initScript هم لازم است چون بعضی صفحات این
    // مقدار را قبل از اجرای initScript کش می‌کنند.
    locale: 'fa-IR',
  });
  context.setDefaultTimeout(opts.timeoutMs ?? 20_000);
  await context.addInitScript(STEALTH_INIT_SCRIPT);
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
