<?php

namespace AIPP\Frontend;

use AIPP\Api\Client;
use AIPP\Support\AippOrderIds;

class PreviewGallery {
    public function register(): void {
        add_shortcode('aipp_preview_gallery', [$this, 'renderShortcode']);

        // F1-5: show the watermarked preview automatically on the WC
        // thank-you and account "view order" pages — no manual order_id
        // shortcode needed.
        add_action('woocommerce_thankyou', [$this, 'renderForWcOrder']);
        add_action('woocommerce_view_order', [$this, 'renderForWcOrder']);
    }

    public function renderShortcode(array $atts): string {
        $atts = shortcode_atts(['order_id' => ''], $atts);
        $orderId = sanitize_text_field((string) $atts['order_id']);

        if ($orderId === '') {
            return '<p>order_id مشخص نشده است.</p>';
        }

        return $this->renderForOrderId($orderId);
    }

    public function renderForWcOrder(int $wcOrderId): void {
        $order = wc_get_order($wcOrderId);
        if (!$order) {
            return;
        }

        $ids = AippOrderIds::forWcOrder($order);

        foreach ($ids as $orderId) {
            echo $this->renderForOrderId((string) $orderId); // phpcs:ignore -- already escaped inside
        }
    }

    private function renderForOrderId(string $orderId): string {
        $client = new Client();
        $result = $client->getOrderStatus($orderId);

        if (empty($result['success'])) {
            return '<p>وضعیت سفارش هنوز آماده نیست.</p>';
        }

        $data = is_array($result['data']) ? $result['data'] : [];
        $order = is_array($data['order'] ?? null) ? $data['order'] : [];
        $files = is_array($order['files'] ?? null) ? $order['files'] : [];

        $html = '<div dir="rtl" class="aipp-preview-gallery">';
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

        // F1-4: the HQ file record exists in storage as soon as the worker
        // finishes (it's generated alongside the preview), but the download
        // link must only be shown to the customer once payment is confirmed
        // — otherwise the presigned URL leaks the paid asset for free.
        $isPaidOrLater = in_array((string) ($order['status'] ?? ''), ['PAID', 'PRINT_READY', 'COMPLETED'], true);

        if ($isPaidOrLater) {
            foreach ($files as $file) {
                if (!is_array($file) || ($file['type'] ?? '') !== 'PRINT_READY') {
                    continue;
                }

                $downloadUrl = esc_url((string) ($file['downloadUrl'] ?? ''));
                if ($downloadUrl !== '') {
                    $html .= '<p><a href="' . $downloadUrl . '" target="_blank" rel="noopener noreferrer">دانلود فایل HQ</a></p>';
                }
            }
        }

        $html .= '</div>';

        return $html;
    }
}
