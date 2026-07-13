<?php

namespace AIPP\Admin;

use AIPP\Api\Client;

class SettingsPage {
    /** Mirrors @aipp/core's AiProvider enum — the only real providers. */
    private const PROVIDERS = ['openai', 'gemini', 'gapgpt'];

    public function register(): void {
        add_action('admin_menu', [$this, 'registerMenu']);
        add_action('admin_init', [$this, 'registerSettings']);
    }

    public function registerMenu(): void {
        add_options_page(
            'AI Print Platform',
            'AI Print Platform',
            'manage_options',
            'aipp-settings',
            [$this, 'renderPage']
        );
    }

    public function registerSettings(): void {
        register_setting('aipp_settings_group', 'aipp_api_url', [
            'type' => 'string',
            'sanitize_callback' => 'esc_url_raw',
        ]);
        register_setting('aipp_settings_group', 'aipp_api_token', [
            'type' => 'string',
            'sanitize_callback' => 'sanitize_text_field',
        ]);
        register_setting('aipp_settings_group', 'aipp_webhook_secret', [
            'type' => 'string',
            'sanitize_callback' => 'sanitize_text_field',
        ]);
    }

    public function renderPage(): void {
        if (!current_user_can('manage_options')) {
            return;
        }

        $testResult = null;
        $providerSaveResult = null;
        $exchangeRateSaveResult = null;
        $marginSaveResult = null;
        $webhookPath = '/wp-json/aipp/v1/webhook';
        $webhookUrl = rtrim((string) get_site_url(), '/') . $webhookPath;
        if (isset($_POST['aipp_test_connection'])) {
            check_admin_referer('aipp_test_connection_action');
            $client = new Client();
            $testResult = $client->testConnection();
        }

        if (isset($_POST['aipp_save_provider_settings'])) {
            check_admin_referer('aipp_provider_settings_action');

            $provider = sanitize_text_field((string) ($_POST['aipp_provider'] ?? ''));
            $apiKey = (string) ($_POST['aipp_provider_api_key'] ?? '');
            $standardModel = sanitize_text_field((string) ($_POST['aipp_standard_model'] ?? ''));
            $premiumModel = sanitize_text_field((string) ($_POST['aipp_premium_model'] ?? ''));
            $costUsdStandardRaw = (string) ($_POST['aipp_cost_usd_standard'] ?? '');
            $costUsdPremiumRaw = (string) ($_POST['aipp_cost_usd_premium'] ?? '');
            $costUsdStandard = $costUsdStandardRaw !== '' ? (float) $costUsdStandardRaw : null;
            $costUsdPremium = $costUsdPremiumRaw !== '' ? (float) $costUsdPremiumRaw : null;

            if (!in_array($provider, self::PROVIDERS, true)) {
                $providerSaveResult = ['success' => false, 'error' => 'پرووایدر نامعتبر است.'];
            } elseif ($apiKey === '') {
                $providerSaveResult = ['success' => false, 'error' => 'کلید API را وارد کنید.'];
            } else {
                $client = new Client();
                $providerSaveResult = $client->updateProviderSettings(
                    $provider,
                    $apiKey,
                    $standardModel,
                    $premiumModel,
                    $costUsdStandard,
                    $costUsdPremium
                );
            }
        }

        if (isset($_POST['aipp_save_exchange_rate'])) {
            check_admin_referer('aipp_exchange_rate_action');

            $mode = sanitize_text_field((string) ($_POST['aipp_exchange_rate_mode'] ?? 'auto'));
            $rateRaw = (string) ($_POST['aipp_manual_usd_toman_rate'] ?? '');
            $rateToman = ($mode === 'manual' && $rateRaw !== '') ? (int) $rateRaw : null;

            if ($mode === 'manual' && $rateToman === null) {
                $exchangeRateSaveResult = ['success' => false, 'error' => 'مقدار نرخ دلار را وارد کنید.'];
            } else {
                $exchangeRateSaveResult = (new Client())->updateExchangeRate($rateToman);
            }
        }

        if (isset($_POST['aipp_save_margin'])) {
            check_admin_referer('aipp_margin_action');

            $mode = sanitize_text_field((string) ($_POST['aipp_margin_mode'] ?? 'default'));
            $marginRaw = (string) ($_POST['aipp_margin_percent'] ?? '');
            $marginPercent = ($mode === 'custom' && $marginRaw !== '') ? (float) $marginRaw : null;

            if ($mode === 'custom' && $marginPercent === null) {
                $marginSaveResult = ['success' => false, 'error' => 'مقدار درصد حاشیه سود را وارد کنید.'];
            } else {
                $marginSaveResult = (new Client())->updateMargin($marginPercent);
            }
        }

        // Always fetched fresh (never cached in wp_options) — the backend is
        // the single source of truth for provider config; the plugin only
        // ever sees isEnabled/model/premiumModel here, never the decrypted key.
        $providerSettings = (new Client())->getProviderSettings();
        $exchangeRate = (new Client())->getExchangeRate();
        $margin = (new Client())->getMargin();

        ?>
        <div class="wrap">
            <h1>AI Print Platform Settings</h1>
            <form method="post" action="options.php">
                <?php settings_fields('aipp_settings_group'); ?>
                <table class="form-table">
                    <tr>
                        <th><label for="aipp_api_url">API URL</label></th>
                        <td>
                            <input type="text" id="aipp_api_url" name="aipp_api_url" value="<?php echo esc_attr((string) get_option('aipp_api_url', 'http://ai-print-api:4010')); ?>" class="regular-text">
                            <p class="description">Docker: <code>http://ai-print-api:4010</code> | Local host: <code>http://localhost:4010</code></p>
                        </td>
                    </tr>
                    <tr>
                        <th><label for="aipp_api_token">API Token</label></th>
                        <td><input type="password" id="aipp_api_token" name="aipp_api_token" value="<?php echo esc_attr((string) get_option('aipp_api_token', '')); ?>" class="regular-text"></td>
                    </tr>
                    <tr>
                        <th><label for="aipp_webhook_secret">Webhook Secret</label></th>
                        <td><input type="text" id="aipp_webhook_secret" name="aipp_webhook_secret" value="<?php echo esc_attr((string) get_option('aipp_webhook_secret', 'change-me-in-production')); ?>" class="regular-text"></td>
                    </tr>
                </table>
                <?php submit_button('Save Settings'); ?>
            </form>

            <p><strong>Webhook URL:</strong> <code><?php echo esc_html($webhookUrl); ?></code></p>

            <form method="post" style="margin-top: 20px;">
                <?php wp_nonce_field('aipp_test_connection_action'); ?>
                <input type="hidden" name="aipp_test_connection" value="1">
                <?php submit_button('Test Connection', 'secondary'); ?>
            </form>

            <?php if (is_array($testResult)) : ?>
                <pre><?php echo esc_html(wp_json_encode($testResult, JSON_PRETTY_PRINT)); ?></pre>
            <?php endif; ?>

            <hr style="margin: 24px 0;">

            <h2>تنظیمات پرووایدر هوش مصنوعی</h2>

            <?php if (is_array($providerSaveResult)) : ?>
                <?php if (!empty($providerSaveResult['success'])) : ?>
                    <div class="notice notice-success"><p>تنظیمات پرووایدر ذخیره و به‌عنوان پیش‌فرض تننت تنظیم شد.</p></div>
                <?php else : ?>
                    <div class="notice notice-error"><p>خطا در ذخیره: <?php echo esc_html($providerSaveResult['error'] ?? wp_json_encode($providerSaveResult['data'] ?? [])); ?></p></div>
                <?php endif; ?>
            <?php endif; ?>

            <?php if (!empty($providerSettings['success'])) : ?>
                <p><strong>پرووایدر پیش‌فرض فعلی:</strong> <code><?php echo esc_html($providerSettings['data']['defaultProvider'] ?? '-'); ?></code></p>
                <?php if (!empty($providerSettings['data']['providers'])) : ?>
                    <table class="widefat striped" style="max-width: 640px;">
                        <thead>
                            <tr>
                                <th>پرووایدر</th>
                                <th>مدل استاندارد (ساده)</th>
                                <th>مدل حرفه‌ای (premium)</th>
                                <th>فعال</th>
                            </tr>
                        </thead>
                        <tbody>
                        <?php foreach ($providerSettings['data']['providers'] as $p) : ?>
                            <tr>
                                <td><?php echo esc_html((string) ($p['provider'] ?? '-')); ?></td>
                                <td><?php echo esc_html((string) ($p['model'] ?? '-')); ?></td>
                                <td><?php echo esc_html((string) ($p['premiumModel'] ?? '-')); ?></td>
                                <td><?php echo !empty($p['isEnabled']) ? '✅' : '❌'; ?></td>
                            </tr>
                        <?php endforeach; ?>
                        </tbody>
                    </table>
                <?php else : ?>
                    <p><em>هنوز هیچ پرووایدری تنظیم نشده — کلید API را زیر وارد کن تا اولین پرووایدر ثبت و پیش‌فرض شود.</em></p>
                <?php endif; ?>
            <?php else : ?>
                <p><em>دریافت وضعیت پرووایدرها از بک‌اند ناموفق بود — API URL/Token بالا را چک کن. (<?php echo esc_html((string) ($providerSettings['error'] ?? 'خطای نامشخص')); ?>)</em></p>
            <?php endif; ?>

            <form method="post" style="margin-top: 16px;">
                <?php wp_nonce_field('aipp_provider_settings_action'); ?>
                <input type="hidden" name="aipp_save_provider_settings" value="1">
                <table class="form-table">
                    <tr>
                        <th><label for="aipp_provider">پرووایدر</label></th>
                        <td>
                            <select id="aipp_provider" name="aipp_provider">
                                <?php foreach (self::PROVIDERS as $providerOption) : ?>
                                    <option value="<?php echo esc_attr($providerOption); ?>"><?php echo esc_html($providerOption); ?></option>
                                <?php endforeach; ?>
                            </select>
                            <p class="description">ذخیره‌ی این فرم، پرووایدر انتخاب‌شده را «پیش‌فرض تننت» هم می‌کند.</p>
                        </td>
                    </tr>
                    <tr>
                        <th><label for="aipp_provider_api_key">کلید API</label></th>
                        <td>
                            <input type="password" id="aipp_provider_api_key" name="aipp_provider_api_key" class="regular-text" autocomplete="off">
                            <p class="description">کلید فقط رمزنگاری‌شده (AES-256-GCM) در بک‌اند ذخیره می‌شود، نه در دیتابیس وردپرس؛ به همین دلیل مقدار فعلی این‌جا نمایش داده نمی‌شود و برای هر ذخیره (حتی فقط تغییر مدل) باید دوباره وارد شود.</p>
                        </td>
                    </tr>
                    <tr>
                        <th><label for="aipp_standard_model">مدل استاندارد (ساده)</label></th>
                        <td><input type="text" id="aipp_standard_model" name="aipp_standard_model" class="regular-text" placeholder="مثلا gpt-4o-mini"></td>
                    </tr>
                    <tr>
                        <th><label for="aipp_premium_model">مدل حرفه‌ای (premium)</label></th>
                        <td><input type="text" id="aipp_premium_model" name="aipp_premium_model" class="regular-text" placeholder="مثلا gpt-4o"></td>
                    </tr>
                    <tr>
                        <th><label for="aipp_cost_usd_standard">هزینه‌ی دلاری هر تصویر — مدل استاندارد</label></th>
                        <td>
                            <input type="number" step="0.001" min="0" id="aipp_cost_usd_standard" name="aipp_cost_usd_standard" class="regular-text" placeholder="مثلا 0.04">
                            <p class="description">همان قیمتی که خود پرووایدر/agent برای تولید یک تصویر با این مدل به شما اعلام می‌کند (دلار).</p>
                        </td>
                    </tr>
                    <tr>
                        <th><label for="aipp_cost_usd_premium">هزینه‌ی دلاری هر تصویر — مدل حرفه‌ای</label></th>
                        <td><input type="number" step="0.001" min="0" id="aipp_cost_usd_premium" name="aipp_cost_usd_premium" class="regular-text" placeholder="مثلا 0.19"></td>
                    </tr>
                </table>
                <p class="description">قیمت نهایی به مشتری از روی همین هزینه‌ی دلاری × نرخ دلار (پایین) محاسبه می‌شود، نه یک عدد تومانی ثابت — با نوسان دلار خودکار به‌روز می‌ماند.</p>
                <?php submit_button('ذخیره تنظیمات پرووایدر'); ?>
            </form>

            <hr style="margin: 24px 0;">

            <h2>نرخ دلار (برای محاسبه‌ی قیمت)</h2>
            <p class="description">
                چون قیمت مدل‌های AI دلاری است، قیمت نمایش‌داده‌شده به مشتری از «هزینه‌ی دلاری هر تصویر (بالا) × این نرخ» محاسبه می‌شود.
                این نرخ به‌صورت خودکار ۳ بار در روز از یک API قابل‌تنظیم (<code>AIPP_EXCHANGE_RATE_API_URL</code> در بک‌اند) به‌روزرسانی می‌شود؛
                اگر پایین را دستی تنظیم کنی، همیشه دستی ارجحیت دارد تا وقتی که آن را پاک کنی.
            </p>

            <?php if (is_array($exchangeRateSaveResult)) : ?>
                <?php if (!empty($exchangeRateSaveResult['success'])) : ?>
                    <div class="notice notice-success"><p>نرخ دلار ذخیره شد.</p></div>
                <?php else : ?>
                    <div class="notice notice-error"><p>خطا در ذخیره: <?php echo esc_html($exchangeRateSaveResult['error'] ?? 'نامشخص'); ?></p></div>
                <?php endif; ?>
            <?php endif; ?>

            <?php if (!empty($exchangeRate['success'])) : ?>
                <?php
                $rateSourceLabels = [
                    'tenant-manual' => 'دستی (تنظیم‌شده در همین صفحه)',
                    'api' => 'خودکار (API)',
                    'manual' => 'دستی',
                    'fallback-default' => 'پیش‌فرض/تنظیم‌نشده',
                ];
                $currentSource = (string) ($exchangeRate['data']['source'] ?? '-');
                ?>
                <p>
                    <strong>نرخ فعلی مورد استفاده در قیمت‌گذاری:</strong>
                    <code><?php echo esc_html(number_format_i18n((float) ($exchangeRate['data']['rateToman'] ?? 0))); ?> تومان</code>
                    به‌ازای هر دلار — منبع: <?php echo esc_html($rateSourceLabels[$currentSource] ?? $currentSource); ?>
                </p>
                <?php if ($currentSource === 'fallback-default') : ?>
                    <p><em>هنوز نه نرخ خودکار و نه نرخ دستی تنظیم نشده — تا وقتی یکی از این دو تنظیم نشود، قیمت‌گذاری واقعی نیست.</em></p>
                <?php endif; ?>
            <?php else : ?>
                <p><em>دریافت نرخ دلار از بک‌اند ناموفق بود. (<?php echo esc_html((string) ($exchangeRate['error'] ?? 'خطای نامشخص')); ?>)</em></p>
            <?php endif; ?>

            <form method="post" style="margin-top: 16px;">
                <?php wp_nonce_field('aipp_exchange_rate_action'); ?>
                <input type="hidden" name="aipp_save_exchange_rate" value="1">
                <table class="form-table">
                    <tr>
                        <th>حالت</th>
                        <td>
                            <label style="margin-inline-end:16px">
                                <input type="radio" name="aipp_exchange_rate_mode" value="auto" checked>
                                خودکار (۳ بار در روز از API)
                            </label>
                            <label>
                                <input type="radio" name="aipp_exchange_rate_mode" value="manual">
                                دستی
                            </label>
                        </td>
                    </tr>
                    <tr>
                        <th><label for="aipp_manual_usd_toman_rate">نرخ دلار به تومان (دستی)</label></th>
                        <td>
                            <input type="number" step="1" min="1" id="aipp_manual_usd_toman_rate" name="aipp_manual_usd_toman_rate" class="regular-text" placeholder="مثلا 950000">
                            <p class="description">فقط وقتی «دستی» انتخاب شده باشد اعمال می‌شود. برای برگشت به حالت خودکار، «خودکار» را انتخاب و ذخیره کن.</p>
                        </td>
                    </tr>
                </table>
                <?php submit_button('ذخیره نرخ دلار'); ?>
            </form>

            <hr style="margin: 24px 0;">

            <h2>حاشیه سود (Margin)</h2>
            <p class="description">
                درصدی که روی هزینه‌ی دلاری هر تصویر (بالا) اضافه می‌شود تا قیمت نهایی مشتری به دست بیاید —
                یعنی: هزینه‌ی دلاری × نرخ دلار × (۱ + این درصد). خالی/پیش‌فرض یعنی از مقدار سراسری پلتفرم استفاده شود.
            </p>

            <?php if (is_array($marginSaveResult)) : ?>
                <?php if (!empty($marginSaveResult['success'])) : ?>
                    <div class="notice notice-success"><p>حاشیه سود ذخیره شد.</p></div>
                <?php else : ?>
                    <div class="notice notice-error"><p>خطا در ذخیره: <?php echo esc_html($marginSaveResult['error'] ?? 'نامشخص'); ?></p></div>
                <?php endif; ?>
            <?php endif; ?>

            <?php if (!empty($margin['success'])) : ?>
                <p>
                    <strong>حاشیه سود فعلی مورد استفاده در قیمت‌گذاری:</strong>
                    <code><?php echo esc_html((string) ($margin['data']['marginPercent'] ?? 0)); ?>٪</code>
                    — منبع: <?php echo !empty($margin['data']['isDefault']) ? 'پیش‌فرض سراسری پلتفرم' : 'اختصاصی (تنظیم‌شده در همین صفحه)'; ?>
                </p>
            <?php else : ?>
                <p><em>دریافت حاشیه سود از بک‌اند ناموفق بود. (<?php echo esc_html((string) ($margin['error'] ?? 'خطای نامشخص')); ?>)</em></p>
            <?php endif; ?>

            <form method="post" style="margin-top: 16px;">
                <?php wp_nonce_field('aipp_margin_action'); ?>
                <input type="hidden" name="aipp_save_margin" value="1">
                <table class="form-table">
                    <tr>
                        <th>حالت</th>
                        <td>
                            <label style="margin-inline-end:16px">
                                <input type="radio" name="aipp_margin_mode" value="default" checked>
                                پیش‌فرض پلتفرم
                            </label>
                            <label>
                                <input type="radio" name="aipp_margin_mode" value="custom">
                                اختصاصی
                            </label>
                        </td>
                    </tr>
                    <tr>
                        <th><label for="aipp_margin_percent">درصد حاشیه سود (اختصاصی)</label></th>
                        <td>
                            <input type="number" step="1" min="0" id="aipp_margin_percent" name="aipp_margin_percent" class="regular-text" placeholder="مثلا 30">
                            <p class="description">فقط وقتی «اختصاصی» انتخاب شده باشد اعمال می‌شود. برای برگشت به پیش‌فرض، «پیش‌فرض پلتفرم» را انتخاب و ذخیره کن.</p>
                        </td>
                    </tr>
                </table>
                <?php submit_button('ذخیره حاشیه سود'); ?>
            </form>
        </div>
        <?php
    }
}
