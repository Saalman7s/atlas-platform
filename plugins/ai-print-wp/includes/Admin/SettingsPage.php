<?php

namespace AIPP\Admin;

use AIPP\Api\Client;

class SettingsPage {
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
        $webhookPath = '/wp-json/aipp/v1/webhook';
        $webhookUrl = rtrim((string) get_site_url(), '/') . $webhookPath;
        if (isset($_POST['aipp_test_connection'])) {
            check_admin_referer('aipp_test_connection_action');
            $client = new Client();
            $testResult = $client->testConnection();
        }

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
        </div>
        <?php
    }
}
