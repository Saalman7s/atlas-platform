/**
 * Site Provisioning Service
 *
 * ساخت واقعی سایت وردپرس روی سرور aaPanel از طریق اسکریپت رسمی
 * `wordpress_deploy` که خود aaPanel با نصبش همراه میاد (agent skill).
 *
 * روش اجرا: SSH به هاست aaPanel و صدا زدن:
 *   sudo btpython <SKILL_PATH> create-site '<json>'
 *
 * چرا SSH و نه aaPanel v2 API مستقیم؟
 * پکیج `@aatilis/aapanel` فقط عملیات خواندن/مدیریت روی سایت‌های موجود داره
 * (لیست، SSL، پلاگین، PHP version...) و هیچ متد ساخت سایت/نصب وردپرس نداره.
 * ساخت درست یک سایت وردپرس (vhost + دیتابیس + wp-config.php + نصب WP-CLI)
 * منطق نسبتاً پیچیده‌ایه که خود aaPanel در قالب این اسکریپت پیاده و نگه‌داری
 * می‌کنه؛ به‌جای پیاده‌سازی موازی و شکننده، از همون استفاده می‌کنیم.
 *
 * نیازمندی‌های production:
 * - SSH_HOST/SSH_USER/SSH_PORT/SSH_PRIVATE_KEY باید به هاست aaPanel واقعی اشاره کنن
 * - کاربر SSH باید بتونه بدون پسورد `sudo btpython ...` را روی مسیر اسکریپت اجرا کنه
 *   (چون دایرکتوری skill فقط برای root قابل خوندنه). ساده‌ترین حالت: کاربر SSH
 *   خودش root باشه (رایج در دیپلوی‌های aaPanel)، یا یک sudoers rule محدود به
 *   همین دستور اضافه بشه.
 */

import { executeSSHCommand, resolvePrivateKey } from '@/lib/ssh-client';

export const WP_HELPER_SCRIPT =
  '/www/server/panel/data/agent/skills/wordpress_deploy/script/wp_helper.py';

export interface ProvisionWordPressInput {
  domain: string;
  siteTitle: string;
  adminUser: string;
  adminEmail: string;
  adminPassword: string;
  phpVersion?: string;
  /** کد locale وردپرس (مثلاً fa_IR، en_US) - پیش‌فرض fa_IR در route.ts */
  language?: string;
  /**
   * سیاست موقت UZ-05: اگر true، بلافاصله بعد از `wp core install` دستور
   * `wp option update blog_public 0` اجرا می‌شه (noindex سایت). محاسبه‌ی
   * این‌که چه سایتی باید noindex بشه (سایت‌های روی زیردامنه‌ی مشترک، نه
   * دامنه‌ی اختصاصی) در route.ts انجام می‌شه، نه اینجا.
   */
  noindex?: boolean;
}

export interface ProvisionWordPressResult {
  success: boolean;
  aaPanelSiteId?: string;
  aaPanelSiteName?: string;
  path?: string;
  database?: string;
  dbUser?: string;
  dbPassword?: string;
  adminUrl?: string;
  sslEnabled?: boolean;
  error?: string;
}

export function getSshConfig() {
  const host = process.env.SSH_HOST ?? process.env.DEV_SSH_HOST;
  const username = process.env.SSH_USER ?? process.env.DEV_SSH_USER ?? 'root';
  const port = parseInt(
    process.env.SSH_PORT ?? process.env.DEV_SSH_PORT ?? '22',
    10,
  );

  if (!host) {
    throw new Error(
      'SSH not configured. Set SSH_HOST/SSH_USER/SSH_PRIVATE_KEY to the aaPanel host.',
    );
  }

  return { host, port, username, privateKey: resolvePrivateKey() };
}

/**
 * خروجی wp_helper.py یک خط لاگ INFO داره و بعدش یک JSON تک‌خطی؛ این تابع
 * فقط اولین JSON object معتبر رو از stdout استخراج می‌کنه.
 */
export function extractJson(stdout: string): unknown {
  const lines = stdout.split('\n');
  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.startsWith('{')) {
      try {
        return JSON.parse(trimmed);
      } catch {
        continue;
      }
    }
  }
  throw new Error(`No JSON found in wp_helper.py output: ${stdout.slice(0, 500)}`);
}

export function isSiteProvisioningConfigured(): boolean {
  return !!(process.env.SSH_HOST ?? process.env.DEV_SSH_HOST);
}

export async function provisionWordPressSite(
  input: ProvisionWordPressInput,
): Promise<ProvisionWordPressResult> {
  try {
    const sshConfig = getSshConfig();

    const payload = JSON.stringify({
      domain: input.domain,
      weblog_title: input.siteTitle,
      user_name: input.adminUser,
      admin_email: input.adminEmail,
      admin_password: input.adminPassword,
      language: input.language || 'fa_IR',
      ...(input.phpVersion ? { php_version: input.phpVersion } : {}),
      ...(input.noindex ? { noindex: true } : {}),
    });

    // اسکیپ تک‌کوت داخل JSON برای shell (خود payload با تک‌کوت wrap میشه)
    const escapedPayload = payload.replace(/'/g, `'\\''`);
    const command = `sudo btpython ${WP_HELPER_SCRIPT} create-site '${escapedPayload}'`;

    // wp_helper.py create-site می‌تواند بیش از ۱۲۰ ثانیه طول بکشد (نصب واقعی
    // وردپرس + پلاگین‌ها روی سرور)؛ چون این تابع دیگر داخل چرخه‌ی request/response
    // اجرا نمی‌شود (فراخوانی fire-and-forget از route.ts)، محدودیت گیت‌وی
    // (ArvanCloud) دیگر مطرح نیست و می‌توانیم timeout سخاوتمندانه‌تری بدهیم.
    const result = await executeSSHCommand(sshConfig, command, {
      timeout: 300_000,
      retries: 1,
    });

    if (!result.stdout.trim() && result.exitCode !== 0) {
      return {
        success: false,
        error: `SSH command exited ${result.exitCode}: ${result.stderr || '(no output)'}`,
      };
    }

    const parsed = extractJson(result.stdout) as {
      status: boolean;
      msg?: string;
      domain?: string;
      path?: string;
      s_id?: number;
      database?: string;
      admin_url?: string;
    };

    if (!parsed.status) {
      return { success: false, error: parsed.msg ?? 'Unknown provisioning error' };
    }

    // create-site فقط نام دیتابیس رو برمی‌گردونه، نه یوزر/پسورد واقعی‌ای که
    // aaPanel ساخته؛ بدون این‌ها backup/restore و phpMyAdmin روی این سایت کار
    // نمی‌کنن (fallback به مقادیر placeholder تصادفی که واقعی نیستن). یک
    // site-info اضافه می‌زنیم تا credential واقعی دیتابیس رو بگیریم.
    let dbUser: string | undefined;
    let dbPassword: string | undefined;
    try {
      const infoCommand = `sudo btpython ${WP_HELPER_SCRIPT} site-info '${JSON.stringify({
        domain: parsed.domain ?? input.domain,
      }).replace(/'/g, `'\\''`)}'`;
      const infoResult = await executeSSHCommand(sshConfig, infoCommand, {
        timeout: 30_000,
        retries: 1,
      });
      const infoParsed = extractJson(infoResult.stdout) as {
        status: boolean;
        data?: { database?: { name?: string; username?: string; password?: string } };
      };
      if (infoParsed.status && infoParsed.data?.database) {
        dbUser = infoParsed.data.database.username;
        dbPassword = infoParsed.data.database.password;
      }
    } catch {
      // اگر site-info fail بشه، سایت خودش با موفقیت ساخته شده؛ فقط credential
      // دیتابیس ناقص می‌مونه (قابل تشخیص چون dbUser/dbPassword خالی برمی‌گردن)
    }

    // create-site خودش SSL درخواست نمی‌کنه (مسیر داخلی متفاوتی از AddSite
    // استاندارد aaPanel داره که تنها جایی‌ست که set_ssl=1 رو پشتیبانی می‌کنه).
    // یک دستور apply-ssl جداگانه (اضافه‌شده به wp_helper.py) گواهی Let's
    // Encrypt واقعی رو با چالش HTTP-01 می‌گیره و روی vhost بایند می‌کنه.
    // اگر fail بشه (مثلاً rate-limit یا تأخیر DNS)، سایت خودش ACTIVE می‌مونه،
    // فقط sslEnabled=false باقی می‌مونه - قابل retry دستی بعداً.
    let sslEnabled = false;
    try {
      const sslCommand = `sudo btpython ${WP_HELPER_SCRIPT} apply-ssl '${JSON.stringify({
        domain: parsed.domain ?? input.domain,
      }).replace(/'/g, `'\\''`)}'`;
      const sslResult = await executeSSHCommand(sshConfig, sslCommand, {
        timeout: 90_000,
        retries: 1,
      });
      const sslParsed = extractJson(sslResult.stdout) as { status: boolean; msg?: string };
      sslEnabled = !!sslParsed.status;
    } catch (sslErr) {
      console.error('[site-provision] apply-ssl failed:', sslErr);
    }

    // create-site همیشه سایت رو با nginx می‌سازه. روی سرورهایی که چند-وب‌سرویسی
    // فعاله (nginx جلو + LiteSpeed/Apache پشت)، سایت‌های وردپرسی باید نهایتاً با
    // LiteSpeed اجرا بشن (کش/سرعت بهتر). اگر سرور چند-وب‌سرویسی نباشه، دستور
    // خودش با یک خطای مشخص برمی‌گرده که اینجا فقط لاگ می‌شه، fail کلی نمی‌شه.
    try {
      const switchCommand = `sudo btpython ${WP_HELPER_SCRIPT} switch-litespeed '${JSON.stringify({
        domain: parsed.domain ?? input.domain,
      }).replace(/'/g, `'\\''`)}'`;
      const switchResult = await executeSSHCommand(sshConfig, switchCommand, {
        timeout: 60_000,
        retries: 1,
      });
      const switchParsed = extractJson(switchResult.stdout) as { status: boolean; msg?: unknown };
      if (!switchParsed.status) {
        console.warn('[site-provision] switch-litespeed skipped/failed:', switchParsed.msg);
      }
    } catch (switchErr) {
      console.error('[site-provision] switch-litespeed failed:', switchErr);
    }

    return {
      success: true,
      aaPanelSiteId: String(parsed.s_id ?? ''),
      aaPanelSiteName: parsed.domain ?? input.domain,
      path: parsed.path,
      database: parsed.database,
      dbUser,
      dbPassword,
      adminUrl: sslEnabled
        ? `https://${parsed.domain ?? input.domain}/wp-admin`
        : parsed.admin_url,
      sslEnabled,
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown provisioning error',
    };
  }
}

/**
 * یوزرنیم تصادفی ۵ تا ۸ کاراکتری برای کاربر ادمین وردپرس (مشابه الگوی خودِ
 * aaPanel برای dbUser)، به‌جای هاردکد کردن "admin" - هدف کاهش سطح حمله
 * brute-force روی wp-login.php.
 */
export function generateWpUsername(): string {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  const length = 5 + Math.floor(Math.random() * 4); // 5..8
  let username = 'u'; // همیشه با حرف شروع بشه
  for (let i = 1; i < length; i++) {
    username += chars[Math.floor(Math.random() * chars.length)];
  }
  return username;
}

export function generateAdminPassword(): string {
  const chars =
    'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%';
  let password = '';
  for (let i = 0; i < 16; i++) {
    password += chars[Math.floor(Math.random() * chars.length)];
  }
  return password;
}
