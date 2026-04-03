<?php

namespace AIPP\Frontend;

use AIPP\Api\Client;

class OrderForm {
    public function register(): void {
        add_shortcode('aipp_order_form', [$this, 'render']);
    }

    public function render(): string {
        $output = '';

        if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['aipp_submit_order'])) {
            if (!isset($_POST['aipp_order_nonce']) || !wp_verify_nonce((string) $_POST['aipp_order_nonce'], 'aipp_order_submit')) {
                return '<p>درخواست نامعتبر است.</p>';
            }

            $services = array_map('sanitize_text_field', (array) ($_POST['services'] ?? []));
            $customPrompt = sanitize_text_field((string) ($_POST['custom_prompt'] ?? ''));
            $priority = sanitize_text_field((string) ($_POST['priority'] ?? 'NORMAL'));
            $outputCount = absint($_POST['output_count'] ?? 1);
            $provider = sanitize_text_field((string) ($_POST['provider'] ?? 'gapgpt'));
            $externalId = sanitize_text_field((string) ($_POST['external_id'] ?? ('WP-' . time())));

            $client = new Client();

            if (!isset($_FILES['input_image']) || !is_array($_FILES['input_image']) || (int) ($_FILES['input_image']['error'] ?? 1) !== UPLOAD_ERR_OK) {
                return '<p>لطفا یک تصویر معتبر برای آپلود انتخاب کنید.</p>';
            }

            $tmpName = (string) ($_FILES['input_image']['tmp_name'] ?? '');
            $fileName = sanitize_file_name((string) ($_FILES['input_image']['name'] ?? 'input.jpg'));
            $mimeType = sanitize_text_field((string) ($_FILES['input_image']['type'] ?? 'image/jpeg'));

            $upload = $client->uploadInputImage($tmpName, $mimeType, $fileName);
            if (empty($upload['success']) || empty($upload['data']['inputFile']['id'])) {
                $output .= '<p>آپلود تصویر به API ناموفق بود.</p>';
                $output .= '<pre>' . esc_html(wp_json_encode($upload, JSON_PRETTY_PRINT)) . '</pre>';
                return $output;
            }

            $inputFileId = sanitize_text_field((string) $upload['data']['inputFile']['id']);

            $result = $client->submitOrder([
                'externalId' => $externalId,
                'services' => $services,
                'customPrompt' => $customPrompt,
                'priority' => $priority,
                'outputCount' => max(1, $outputCount),
                'provider' => $provider,
                'inputFileId' => $inputFileId,
            ]);

            $output .= '<pre>' . esc_html(wp_json_encode($result, JSON_PRETTY_PRINT)) . '</pre>';
        }

        $output .= '<form method="post" enctype="multipart/form-data" dir="rtl" style="max-width:640px">';
        $output .= wp_nonce_field('aipp_order_submit', 'aipp_order_nonce', true, false);
        $output .= '<h3>ثبت سفارش هوش مصنوعی</h3>';
        $output .= '<p><label>تصویر ورودی:<br><input type="file" name="input_image" accept="image/*" required></label></p>';
        $output .= '<p><label>شناسه خارجی سفارش:<br><input type="text" name="external_id" style="width:100%" placeholder="WP-ORDER-1001"></label></p>';
        $output .= '<p><label>سرویس‌ها:</label><br>';
        $output .= '<label><input type="checkbox" name="services[]" value="portrait_retouch"> روتوش پرتره</label><br>';
        $output .= '<label><input type="checkbox" name="services[]" value="background_remove"> حذف پس‌زمینه</label><br>';
        $output .= '<label><input type="checkbox" name="services[]" value="artistic_style"> تبدیل هنری</label><br>';
        $output .= '<label><input type="checkbox" name="services[]" value="photo_restore"> احیای عکس</label><br>';
        $output .= '<label><input type="checkbox" name="services[]" value="clothing_change"> تغییر لباس</label><br>';
        $output .= '<label><input type="checkbox" name="services[]" value="poster_create"> ساخت پوستر</label></p>';
        $output .= '<p><label>پرامپت سفارشی:<br><textarea name="custom_prompt" rows="3" style="width:100%"></textarea></label></p>';
        $output .= '<p><label>تعداد خروجی: <input type="number" name="output_count" min="1" max="10" value="1"></label></p>';
        $output .= '<p><label>اولویت: <select name="priority"><option value="NORMAL">عادی</option><option value="URGENT">فوری</option></select></label></p>';
        $output .= '<p><label>Provider: <select name="provider"><option value="gapgpt">GapGPT</option><option value="standard">Standard</option><option value="economic">Economic</option><option value="openai">OpenAI</option><option value="gemini">Gemini</option></select></label></p>';
        $output .= '<p><button type="submit" name="aipp_submit_order" value="1">ارسال سفارش</button></p>';
        $output .= '</form>';

        return $output;
    }
}
