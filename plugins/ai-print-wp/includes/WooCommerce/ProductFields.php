<?php

namespace AIPP\WooCommerce;

use AIPP\Api\Client;

/**
 * F1-1/F1-2: turns a simple WooCommerce product into an "AI print" product —
 * adds service/tier/image fields on the product page, validates them before
 * add-to-cart, carries the selection through cart -> checkout -> order item,
 * and recalculates cart price from `pricing.service.ts` (via the API) so WP
 * never hardcodes prices independently.
 *
 * Source of truth for service keys/labels/prices (TS side): @aipp/core's
 * `SERVICE_CATALOG` (packages/ai-print/core/src/constants/services.ts),
 * consumed by pricing.service.ts, wp-orders.service.ts::toServiceType, and
 * the dashboard's orders/new page. PHP can't import that module directly, so
 * `self::SERVICES` below is a manually-synced copy — keep it in sync with
 * `SERVICE_CATALOG` when services are added/renamed (T5-3). `OrderForm.php`
 * reuses this constant instead of keeping its own copy.
 */
class ProductFields {
    public const SERVICES = [
        'portrait_retouch'  => 'روتوش پرتره',
        'background_remove' => 'حذف پس‌زمینه',
        'artistic_style'    => 'تبدیل هنری',
        'photo_restore'     => 'احیای عکس',
        'clothing_change'   => 'تغییر لباس',
        'poster_create'     => 'ساخت پوستر',
    ];

    public function register(): void {
        add_action('woocommerce_product_options_general_product_data', [$this, 'renderAdminField']);
        add_action('woocommerce_process_product_meta', [$this, 'saveAdminField']);

        add_action('woocommerce_before_add_to_cart_form', [$this, 'enableFileUploadOnForm']);
        add_action('woocommerce_before_add_to_cart_button', [$this, 'renderFrontendFields']);
        add_filter('woocommerce_add_to_cart_validation', [$this, 'validateAddToCart'], 10, 3);
        add_filter('woocommerce_add_cart_item_data', [$this, 'addCartItemData'], 10, 3);
        add_filter('woocommerce_get_item_data', [$this, 'displayCartItemData'], 10, 2);
        add_action('woocommerce_before_calculate_totals', [$this, 'recalculateCartTotals']);

        add_action('woocommerce_checkout_create_order_line_item', [$this, 'persistOrderItemMeta'], 10, 4);
    }

    public function renderAdminField(): void {
        global $post;

        echo '<div class="options_group">';
        woocommerce_wp_checkbox([
            'id' => '_aipp_enabled',
            'label' => 'سرویس چاپ هوشمند AI',
            'description' => 'فعال‌سازی انتخاب سرویس/سطح ویرایش/آپلود تصویر روی صفحه‌ی محصول. قیمت واقعی از پرووایدر AI محاسبه و جایگزین قیمت محصول می‌شود (قیمت محصول را می‌توان صفر گذاشت).',
            'value' => get_post_meta($post->ID, '_aipp_enabled', true),
        ]);
        echo '</div>';
    }

    public function saveAdminField(int $productId): void {
        $enabled = isset($_POST['_aipp_enabled']) ? 'yes' : 'no';
        update_post_meta($productId, '_aipp_enabled', $enabled);
    }

    private function isAippProduct(int $productId): bool {
        return get_post_meta($productId, '_aipp_enabled', true) === 'yes';
    }

    public function enableFileUploadOnForm(): void {
        global $product;
        if (!$product || !$this->isAippProduct($product->get_id())) {
            return;
        }

        // WooCommerce's default single-product cart form has no multipart
        // encoding; add it so the input-image file field below actually uploads.
        //
        // Some themes (e.g. Woodmart, via addToCartAllTypes.js) hijack every
        // `form.cart` submit with a delegated *bubble-phase* listener on
        // document.body that AJAX-submits `form.serialize()` instead of a
        // real page submit. jQuery's `.serialize()` silently drops
        // `<input type="file">` values, so the uploaded image never reaches
        // the server and `validateAddToCart()` always rejects it — from the
        // shopper's perspective, "add to cart" just does nothing. A
        // *capture-phase* listener on `document` always runs before any
        // bubble-phase listener on an ancestor (including document.body)
        // gets the event, so calling stopPropagation() here forces a real
        // full multipart POST for this specific form, regardless of which
        // theme (if any) tries to AJAX-ify add-to-cart.
        echo <<<'HTML'
<script>
document.addEventListener("DOMContentLoaded", function () {
    var f = document.querySelector("form.cart");
    if (!f || !f.querySelector('input[name="aipp_input_image"]')) {
        return;
    }
    f.setAttribute("enctype", "multipart/form-data");
    document.addEventListener("submit", function (e) {
        if (e.target === f) {
            e.stopPropagation();
        }
    }, true);
});
</script>
HTML;
    }

    public function renderFrontendFields(): void {
        global $product;
        if (!$product || !$this->isAippProduct($product->get_id())) {
            return;
        }

        wp_nonce_field('aipp_add_to_cart', 'aipp_add_to_cart_nonce');

        echo '<div class="aipp-fields" style="margin-bottom:16px">';

        echo '<p><strong>تصویر ورودی (الزامی):</strong><br>';
        echo '<input type="file" name="aipp_input_image" accept="image/*" required></p>';

        echo '<p><strong>سرویس‌ها (حداقل یکی):</strong><br>';
        foreach (self::SERVICES as $key => $label) {
            echo '<label style="margin-inline-end:12px"><input type="checkbox" name="aipp_services[]" value="' . esc_attr($key) . '"> ' . esc_html($label) . '</label>';
        }
        echo '</p>';

        echo '<p><strong>سطح ویرایش:</strong><br>';
        echo '<label style="margin-inline-end:12px"><input type="radio" name="aipp_model_tier" value="standard" checked> ساده</label>';
        echo '<label><input type="radio" name="aipp_model_tier" value="premium"> حرفه‌ای (هزینه‌ی اضافه)</label>';
        echo '</p>';

        echo '</div>';
    }

    /**
     * @param mixed $variationId
     */
    public function validateAddToCart(bool $passed, int $productId, int $quantity, $variationId = null): bool {
        if (!$this->isAippProduct($productId)) {
            return $passed;
        }

        if (!isset($_POST['aipp_add_to_cart_nonce']) || !wp_verify_nonce((string) $_POST['aipp_add_to_cart_nonce'], 'aipp_add_to_cart')) {
            wc_add_notice('درخواست نامعتبر است.', 'error');
            return false;
        }

        $services = array_map('sanitize_text_field', (array) ($_POST['aipp_services'] ?? []));
        if (empty($services)) {
            wc_add_notice('لطفا حداقل یک سرویس را انتخاب کنید.', 'error');
            return false;
        }

        if (!isset($_FILES['aipp_input_image']) || (int) ($_FILES['aipp_input_image']['error'] ?? 1) !== UPLOAD_ERR_OK) {
            wc_add_notice('لطفا یک تصویر معتبر برای آپلود انتخاب کنید.', 'error');
            return false;
        }

        return $passed;
    }

    /**
     * @param array<string, mixed> $cartItemData
     */
    public function addCartItemData(array $cartItemData, int $productId, int $variationId): array {
        if (!$this->isAippProduct($productId)) {
            return $cartItemData;
        }

        $services = array_map('sanitize_text_field', (array) ($_POST['aipp_services'] ?? []));
        $modelTier = sanitize_text_field((string) ($_POST['aipp_model_tier'] ?? 'standard'));
        $modelTier = $modelTier === 'premium' ? 'premium' : 'standard';

        $tmpRelativePath = $this->storeUploadedImage($_FILES['aipp_input_image'] ?? null);
        if ($tmpRelativePath === null) {
            return $cartItemData;
        }

        $cartItemData['aipp_services'] = $services;
        $cartItemData['aipp_model_tier'] = $modelTier;
        $cartItemData['aipp_input_tmp_path'] = $tmpRelativePath;
        $cartItemData['aipp_input_file_name'] = sanitize_file_name((string) ($_FILES['aipp_input_image']['name'] ?? 'input.jpg'));
        $cartItemData['aipp_input_mime_type'] = sanitize_text_field((string) ($_FILES['aipp_input_image']['type'] ?? 'image/jpeg'));
        // Ensures each upload becomes its own cart line item instead of merging quantities.
        $cartItemData['aipp_unique_key'] = wp_generate_password(8, false, false);

        return $cartItemData;
    }

    /**
     * @param array<string, mixed>|null $file
     */
    private function storeUploadedImage(?array $file): ?string {
        if (!$file || (int) ($file['error'] ?? 1) !== UPLOAD_ERR_OK) {
            return null;
        }

        $uploadDir = wp_upload_dir();
        $targetDir = trailingslashit($uploadDir['basedir']) . 'aipp-tmp';
        if (!file_exists($targetDir)) {
            wp_mkdir_p($targetDir);
            file_put_contents($targetDir . '/index.php', "<?php\n// Silence is golden.\n");
        }

        $originalName = sanitize_file_name((string) ($file['name'] ?? 'input.jpg'));
        $uniqueName = wp_unique_filename($targetDir, $originalName);
        $targetPath = $targetDir . '/' . $uniqueName;

        if (!move_uploaded_file($file['tmp_name'], $targetPath)) {
            return null;
        }

        return 'aipp-tmp/' . $uniqueName;
    }

    /**
     * @param array<int, array<string, mixed>> $itemData
     * @param array<string, mixed> $cartItem
     * @return array<int, array<string, mixed>>
     */
    public function displayCartItemData(array $itemData, array $cartItem): array {
        if (empty($cartItem['aipp_services'])) {
            return $itemData;
        }

        $services = (array) $cartItem['aipp_services'];
        $labels = array_map(
            fn(string $key) => self::SERVICES[$key] ?? $key,
            $services,
        );

        $itemData[] = [
            'name' => 'سرویس‌های AI',
            'value' => implode('، ', $labels),
        ];
        $itemData[] = [
            'name' => 'سطح ویرایش',
            'value' => ($cartItem['aipp_model_tier'] ?? 'standard') === 'premium' ? 'حرفه‌ای' : 'ساده',
        ];

        return $itemData;
    }

    public function recalculateCartTotals(\WC_Cart $cart): void {
        if (is_admin() && !defined('DOING_AJAX')) {
            return;
        }

        $client = new Client();

        foreach ($cart->get_cart() as $cartItem) {
            if (empty($cartItem['aipp_services'])) {
                continue;
            }

            $services = (array) $cartItem['aipp_services'];
            $modelTier = (string) ($cartItem['aipp_model_tier'] ?? 'standard');
            $quantity = (int) ($cartItem['quantity'] ?? 1);

            $result = $client->calculatePricing($services, $modelTier, $quantity);
            $totalPrice = $result['data']['totalPrice'] ?? null;

            if (!empty($result['success']) && is_numeric($totalPrice)) {
                // Pricing already accounts for outputCount (quantity); set the
                // line's unit price to totalPrice/quantity so WC's qty * price
                // math reproduces the same total.
                $unitPrice = $quantity > 0 ? ((float) $totalPrice / $quantity) : (float) $totalPrice;
                $cartItem['data']->set_price($unitPrice);
            }
        }
    }

    /**
     * @param array<string, mixed> $values
     */
    public function persistOrderItemMeta(\WC_Order_Item_Product $item, string $cartItemKey, array $values, \WC_Order $order): void {
        if (empty($values['aipp_services'])) {
            return;
        }

        $item->add_meta_data('_aipp_services', wp_json_encode($values['aipp_services']), true);
        $item->add_meta_data('_aipp_model_tier', (string) ($values['aipp_model_tier'] ?? 'standard'), true);
        $item->add_meta_data('_aipp_input_tmp_path', (string) ($values['aipp_input_tmp_path'] ?? ''), true);
        $item->add_meta_data('_aipp_input_mime_type', (string) ($values['aipp_input_mime_type'] ?? 'image/jpeg'), true);

        $labels = array_map(
            fn(string $key) => self::SERVICES[$key] ?? $key,
            (array) $values['aipp_services'],
        );
        $tierLabel = ($values['aipp_model_tier'] ?? 'standard') === 'premium' ? 'حرفه‌ای' : 'ساده';
        $item->add_meta_data('گزینه‌های AI', implode('، ', $labels) . ' — سطح: ' . $tierLabel, true);
    }
}
