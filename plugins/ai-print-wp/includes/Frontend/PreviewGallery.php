<?php

namespace AIPP\Frontend;

use AIPP\Api\Client;

class PreviewGallery {
    public function register(): void {
        add_shortcode('aipp_preview_gallery', [$this, 'render']);
    }

    public function render(array $atts): string {
        $atts = shortcode_atts(['order_id' => ''], $atts);
        $orderId = sanitize_text_field((string) $atts['order_id']);

        if ($orderId === '') {
            return '<p>order_id مشخص نشده است.</p>';
        }

        $client = new Client();
        $result = $client->getOrderStatus($orderId);

        if (empty($result['success'])) {
            return '<p>خطا در دریافت وضعیت سفارش.</p><pre>' . esc_html(wp_json_encode($result, JSON_PRETTY_PRINT)) . '</pre>';
        }

        $data = is_array($result['data']) ? $result['data'] : [];
        $order = is_array($data['order'] ?? null) ? $data['order'] : [];
        $files = is_array($order['files'] ?? null) ? $order['files'] : [];

        $html = '<div dir="rtl">';
        $html .= '<h3>گالری پیش‌نمایش</h3>';
        $html .= '<p>وضعیت سفارش: <strong>' . esc_html((string) ($order['status'] ?? 'UNKNOWN')) . '</strong></p>';

        $previewCount = 0;
        foreach ($files as $file) {
            if (!is_array($file) || ($file['type'] ?? '') !== 'PREVIEW') {
                continue;
            }

            $previewUrl = esc_url((string) ($file['downloadUrl'] ?? ''));
            if ($previewUrl === '') {
                continue;
            }

            $previewCount++;
            $html .= '<a href="' . $previewUrl . '" target="_blank" rel="noopener noreferrer" style="display:inline-block;margin:4px">';
            $html .= '<img src="' . $previewUrl . '" alt="preview" style="width:180px;height:180px;object-fit:cover;border-radius:8px;border:1px solid #ddd" />';
            $html .= '</a>';
        }

        if ($previewCount === 0) {
            $html .= '<p>هنوز پیش‌نمایشی آماده نشده است.</p>';
        }

        foreach ($files as $file) {
            if (!is_array($file) || ($file['type'] ?? '') !== 'PRINT_READY') {
                continue;
            }

            $downloadUrl = esc_url((string) ($file['downloadUrl'] ?? ''));
            if ($downloadUrl !== '') {
                $html .= '<p><a href="' . $downloadUrl . '" target="_blank" rel="noopener noreferrer">دانلود فایل HQ</a></p>';
            }
        }

        $html .= '<details><summary>Raw Response</summary><pre>' . esc_html(wp_json_encode($data, JSON_PRETTY_PRINT)) . '</pre></details>';
        $html .= '</div>';

        return $html;
    }
}
