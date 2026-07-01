<?php

namespace AIPP\Admin;

use AIPP\Api\Client;
use AIPP\Support\AippOrderIds;

/**
 * F1-6/F1-7: HPOS-compatible metabox on the WC order edit screen — shows
 * AIPP order status and a "download HQ" action that fetches a fresh
 * presigned URL on demand (never stores/reuses the 15-minute TTL link),
 * plus a retry button for failed releases.
 */
class OrderMetabox {
    private const DOWNLOAD_ACTION = 'aipp_download_hq';
    private const RETRY_ACTION = 'aipp_retry_release';

    public function register(): void {
        add_action('add_meta_boxes', [$this, 'registerMetabox']);
        add_action('admin_post_' . self::DOWNLOAD_ACTION, [$this, 'handleDownload']);
        add_action('admin_post_' . self::RETRY_ACTION, [$this, 'handleRetry']);
        add_action('admin_notices', [$this, 'renderNotices']);
    }

    public function registerMetabox(): void {
        $screen = function_exists('wc_get_page_screen_id')
            ? wc_get_page_screen_id('shop-order')
            : 'shop_order';

        add_meta_box(
            'aipp_order_status',
            'AI Print Platform',
            [$this, 'renderMetabox'],
            $screen,
            'side',
            'default',
        );
    }

    /**
     * @param \WP_Post|\WC_Order $postOrOrder
     */
    public function renderMetabox($postOrOrder): void {
        $order = $postOrOrder instanceof \WC_Order ? $postOrOrder : wc_get_order($postOrOrder->ID);
        if (!$order) {
            echo '<p>سفارش یافت نشد.</p>';
            return;
        }

        $ids = AippOrderIds::forWcOrder($order);
        if (empty($ids)) {
            echo '<p>هنوز سفارش AI برای این سفارش ثبت نشده است.</p>';
            return;
        }

        $client = new Client();

        foreach ($ids as $aippOrderId) {
            $status = $client->getOrderStatus($aippOrderId);
            $orderData = is_array($status['data']['order'] ?? null) ? $status['data']['order'] : [];
            $currentStatus = (string) ($orderData['status'] ?? 'UNKNOWN');

            echo '<p><strong>' . esc_html($aippOrderId) . '</strong><br>وضعیت: <code>' . esc_html($currentStatus) . '</code></p>';

            if ($currentStatus === 'PRINT_READY' || $currentStatus === 'PAID') {
                echo $this->renderActionForm(self::DOWNLOAD_ACTION, $order->get_id(), $aippOrderId, 'دانلود فایل HQ');
            }

            if (in_array($currentStatus, ['FAILED', 'PAID', 'PRINT_READY'], true)) {
                echo $this->renderActionForm(self::RETRY_ACTION, $order->get_id(), $aippOrderId, 'تلاش مجدد release');
            }
        }
    }

    private function renderActionForm(string $action, int $wcOrderId, string $aippOrderId, string $label): string {
        $nonce = wp_create_nonce($action . '_' . $aippOrderId);
        $url = admin_url('admin-post.php');

        return '<form method="post" action="' . esc_url($url) . '" style="margin:6px 0">'
            . '<input type="hidden" name="action" value="' . esc_attr($action) . '">'
            . '<input type="hidden" name="wc_order_id" value="' . esc_attr((string) $wcOrderId) . '">'
            . '<input type="hidden" name="aipp_order_id" value="' . esc_attr($aippOrderId) . '">'
            . '<input type="hidden" name="_wpnonce" value="' . esc_attr($nonce) . '">'
            . '<button type="submit" class="button">' . esc_html($label) . '</button>'
            . '</form>';
    }

    public function handleDownload(): void {
        [$wcOrderId, $aippOrderId] = $this->verifyAndReadRequest(self::DOWNLOAD_ACTION);

        $client = new Client();
        $result = $client->releaseHQ($aippOrderId);
        $downloadUrl = (string) ($result['data']['downloadUrl'] ?? '');

        if (empty($result['success']) || $downloadUrl === '') {
            $this->redirectBack($wcOrderId, 'error', 'دریافت فایل HQ ناموفق بود: ' . wp_json_encode($result));
            return;
        }

        wp_redirect($downloadUrl);
        exit;
    }

    public function handleRetry(): void {
        [$wcOrderId, $aippOrderId] = $this->verifyAndReadRequest(self::RETRY_ACTION);

        $client = new Client();
        $paid = $client->markPaid($aippOrderId);
        $release = $client->releaseHQ($aippOrderId);

        if (empty($release['success'])) {
            $this->redirectBack($wcOrderId, 'error', 'تلاش مجدد ناموفق بود: ' . wp_json_encode($release));
            return;
        }

        $this->redirectBack($wcOrderId, 'success', 'release با موفقیت انجام شد.');
    }

    /**
     * @return array{0: int, 1: string}
     */
    private function verifyAndReadRequest(string $action): array {
        if (!current_user_can('manage_woocommerce')) {
            wp_die('دسترسی غیرمجاز.');
        }

        $wcOrderId = absint($_POST['wc_order_id'] ?? 0);
        $aippOrderId = sanitize_text_field((string) ($_POST['aipp_order_id'] ?? ''));
        $nonce = (string) ($_POST['_wpnonce'] ?? '');

        if ($aippOrderId === '' || !wp_verify_nonce($nonce, $action . '_' . $aippOrderId)) {
            wp_die('درخواست نامعتبر است.');
        }

        return [$wcOrderId, $aippOrderId];
    }

    private function redirectBack(int $wcOrderId, string $type, string $message): void {
        set_transient('aipp_notice_' . get_current_user_id(), ['type' => $type, 'message' => $message], 60);
        wp_redirect($this->orderEditUrl($wcOrderId));
        exit;
    }

    private function orderEditUrl(int $wcOrderId): string {
        $order = wc_get_order($wcOrderId);
        if ($order && method_exists($order, 'get_edit_order_url')) {
            return $order->get_edit_order_url();
        }

        return admin_url('post.php?post=' . $wcOrderId . '&action=edit');
    }

    public function renderNotices(): void {
        $notice = get_transient('aipp_notice_' . get_current_user_id());
        if (!$notice || !is_array($notice)) {
            return;
        }

        delete_transient('aipp_notice_' . get_current_user_id());
        $class = ($notice['type'] ?? '') === 'error' ? 'notice-error' : 'notice-success';
        echo '<div class="notice ' . esc_attr($class) . ' is-dismissible"><p>' . esc_html((string) ($notice['message'] ?? '')) . '</p></div>';
    }
}
