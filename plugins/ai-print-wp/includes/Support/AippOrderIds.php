<?php

namespace AIPP\Support;

/**
 * Reads the AIPP order id(s) linked to a WC order by CheckoutHandler.
 * Single place for this lookup so Hooks.php, PreviewGallery.php and
 * Admin\OrderMetabox.php don't each duplicate the `_aipp_order_ids` /
 * `_aipp_order_id` fallback logic.
 */
class AippOrderIds {
    /** @return string[] */
    public static function forWcOrder(\WC_Order $order): array {
        $ids = json_decode((string) $order->get_meta('_aipp_order_ids'), true);
        if (is_array($ids) && !empty($ids)) {
            return array_map('strval', $ids);
        }

        $single = $order->get_meta('_aipp_order_id');
        return $single ? [(string) $single] : [];
    }
}
