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
    }
});
