<?php

namespace AIPP\WooCommerce;

use AIPP\Api\Client;

/**
 * F1-3: closes the loop that was previously missing entirely — creates the
 * AIPP order(s) for a WC order's AI-print line items and stores the
 * resulting `_aipp_order_id(s)` on the WC order so payment/release hooks
 * (Hooks.php) and the customer-facing preview (PreviewGallery.php) can find
 * them. Runs once per checkout; safe to re-run (skips items already linked).
 *
 * Hooked on BOTH the classic checkout action (`woocommerce_checkout_order_processed`,
 * order id) and the Cart & Checkout Blocks / Store API equivalent
 * (`woocommerce_store_api_checkout_order_processed`, WC_Order object) — this
 * store's active theme uses the block checkout exclusively, and the block
 * flow does NOT fire the classic action at all.
 */
class CheckoutHandler {
    public function register(): void {
        add_action('woocommerce_checkout_order_processed', [$this, 'submitAippOrdersById']);
        add_action('woocommerce_store_api_checkout_order_processed', [$this, 'submitAippOrders']);
    }

    public function submitAippOrdersById(int $wcOrderId): void {
        $order = wc_get_order($wcOrderId);
        if ($order) {
            $this->submitAippOrders($order);
        }
    }

    public function submitAippOrders(\WC_Order $order): void {
        $client = new Client();
        $linkedOrderIds = [];
        $existingRaw = $order->get_meta('_aipp_order_ids');
        $existing = json_decode((string) $existingRaw, true);
        if (is_array($existing)) {
            $linkedOrderIds = $existing;
        }

        foreach ($order->get_items() as $item) {
            if (!$item instanceof \WC_Order_Item_Product) {
                continue;
            }

            // Already submitted for this item (e.g. hook fired twice) — skip.
            if ($item->get_meta('_aipp_order_id')) {
                continue;
            }

            $servicesRaw = $item->get_meta('_aipp_services');
            $services = json_decode((string) $servicesRaw, true);
            if (!is_array($services) || empty($services)) {
                continue;
            }

            $modelTier = (string) $item->get_meta('_aipp_model_tier');
            $modelTier = $modelTier === 'premium' ? 'premium' : 'standard';
            $tmpRelativePath = (string) $item->get_meta('_aipp_input_tmp_path');
            $mimeType = (string) ($item->get_meta('_aipp_input_mime_type') ?: 'image/jpeg');

            $uploadDir = wp_upload_dir();
            $absolutePath = trailingslashit($uploadDir['basedir']) . $tmpRelativePath;
            if ($tmpRelativePath === '' || !file_exists($absolutePath)) {
                $item->add_meta_data('_aipp_error', 'Input image file missing on checkout', true);
                $item->save();
                continue;
            }

            $upload = $client->uploadInputImage($absolutePath, $mimeType, basename($absolutePath));
            if (empty($upload['success']) || empty($upload['data']['inputFile']['id'])) {
                $item->add_meta_data('_aipp_error', 'Upload failed: ' . wp_json_encode($upload), true);
                $item->save();
                continue;
            }

            $inputFileId = (string) $upload['data']['inputFile']['id'];

            $result = $client->submitOrder([
                'externalId' => $order->get_id() . '-' . $item->get_id(),
                'services' => $services,
                'modelTier' => $modelTier,
                'outputCount' => max(1, (int) $item->get_quantity()),
                'inputFileId' => $inputFileId,
            ]);

            if (empty($result['success']) || empty($result['data']['orderId'])) {
                $item->add_meta_data('_aipp_error', 'Order submission failed: ' . wp_json_encode($result), true);
                $item->save();
                continue;
            }

            $aippOrderId = (string) $result['data']['orderId'];
            $item->add_meta_data('_aipp_order_id', $aippOrderId, true);
            $item->save();
            $linkedOrderIds[] = $aippOrderId;

            // Local temp copy is no longer needed once it's stored via the API.
            @unlink($absolutePath);
        }

        if (empty($linkedOrderIds)) {
            return;
        }

        $order->update_meta_data('_aipp_order_ids', wp_json_encode(array_values(array_unique($linkedOrderIds))));
        // Kept for backward compatibility with code that reads a single id.
        $order->update_meta_data('_aipp_order_id', $linkedOrderIds[0]);
        $order->save();
    }
}
