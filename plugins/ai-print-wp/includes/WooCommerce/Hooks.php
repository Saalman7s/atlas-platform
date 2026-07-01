<?php

namespace AIPP\WooCommerce;

use AIPP\Api\Client;
use AIPP\Support\AippOrderIds;

/**
 * F1-4: releases the HQ file only after payment. `_aipp_order_id`/`_aipp_order_ids`
 * are populated by CheckoutHandler (F1-3); before that, this is a no-op.
 *
 * Note: intentionally does NOT hook `woocommerce_order_status_processing` —
 * that status doesn't reliably imply payment (e.g. COD orders). Only the
 * payment-complete event triggers release.
 */
class Hooks {
    public function register(): void {
        add_action('woocommerce_payment_complete', [$this, 'onPaymentComplete']);
        add_action('woocommerce_order_status_completed', [$this, 'onOrderStatusCompleted']);
    }

    public function onPaymentComplete(int $wcOrderId): void {
        $this->releaseOrder($wcOrderId);
    }

    public function onOrderStatusCompleted(int $wcOrderId): void {
        $this->releaseOrder($wcOrderId);
        $this->markCompleted($wcOrderId);
    }

    private function releaseOrder(int $wcOrderId): void {
        $order = wc_get_order($wcOrderId);
        $ids = $order ? AippOrderIds::forWcOrder($order) : [];
        if (empty($ids)) {
            return;
        }

        $client = new Client();
        $responses = [];
        foreach ($ids as $id) {
            $client->markPaid($id);
            $responses[$id] = $client->releaseHQ($id);
        }

        $order->update_meta_data('_aipp_release_response', wp_json_encode($responses));
        $order->save();
    }

    private function markCompleted(int $wcOrderId): void {
        $order = wc_get_order($wcOrderId);
        $ids = $order ? AippOrderIds::forWcOrder($order) : [];
        if (empty($ids)) {
            return;
        }

        $client = new Client();
        foreach ($ids as $id) {
            $client->markCompleted($id);
        }
    }
}
