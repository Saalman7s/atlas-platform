<?php

namespace AIPP\WooCommerce;

use AIPP\Api\Client;

class Hooks {
    public function register(): void {
        add_action('woocommerce_payment_complete', [$this, 'onPaymentComplete']);
        add_action('woocommerce_order_status_processing', [$this, 'onOrderStatusRelease']);
        add_action('woocommerce_order_status_completed', [$this, 'onOrderStatusRelease']);
        add_filter('product_type_selector', [$this, 'registerProductType']);
    }

    public function registerProductType(array $types): array {
        $types['aipp_service'] = 'AI Print Service';
        return $types;
    }

    public function onPaymentComplete(int $wcOrderId): void {
        $this->releaseOrder($wcOrderId);
    }

    public function onOrderStatusRelease(int $wcOrderId): void {
        $this->releaseOrder($wcOrderId);
    }

    private function releaseOrder(int $wcOrderId): void {
        $aippOrderId = get_post_meta($wcOrderId, '_aipp_order_id', true);
        if (!$aippOrderId) {
            return;
        }

        $client = new Client();
        $response = $client->releaseHQ((string) $aippOrderId);

        update_post_meta($wcOrderId, '_aipp_release_response', wp_json_encode($response));
    }
}
