<?php
/**
 * Plugin Name: AI Print Platform
 * Description: Bridge WooCommerce with AI Print Platform API.
 * Version: 0.1.0
 * Author: AIPP
 */

if (!defined('ABSPATH')) {
    exit;
}

require_once __DIR__ . '/includes/Autoloader.php';

\AIPP\Autoloader::register();

add_action('plugins_loaded', static function () {
    (new \AIPP\Admin\SettingsPage())->register();
    (new \AIPP\Webhook\Receiver())->register();
    (new \AIPP\Frontend\OrderForm())->register();
    (new \AIPP\Frontend\PreviewGallery())->register();

    if (class_exists('WooCommerce')) {
        (new \AIPP\WooCommerce\Hooks())->register();
        (new \AIPP\WooCommerce\ProductFields())->register();
        (new \AIPP\WooCommerce\CheckoutHandler())->register();
        (new \AIPP\Admin\OrderMetabox())->register();
    }
});

// F1-6: declare HPOS (High-Performance Order Storage) compatibility.
add_action('before_woocommerce_init', static function () {
    if (class_exists(\Automattic\WooCommerce\Utilities\FeaturesUtil::class)) {
        \Automattic\WooCommerce\Utilities\FeaturesUtil::declare_compatibility('custom_order_tables', __FILE__);
    }
});
