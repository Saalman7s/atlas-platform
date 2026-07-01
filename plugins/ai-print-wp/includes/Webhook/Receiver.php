<?php

namespace AIPP\Webhook;

class Receiver {
    public function register(): void {
        add_action('rest_api_init', function () {
            register_rest_route('aipp/v1', '/webhook', [
                'methods' => 'POST',
                'callback' => [$this, 'handle'],
                'permission_callback' => '__return_true',
            ]);
        });
    }

    /**
     * Signature format: `X-AIPP-Signature` header holds the raw lowercase
     * hex HMAC-SHA256 of the request body (no `sha256=` prefix). Must match
     * buildAippWebhookSignature() in packages/core/wp/src/index.ts.
     */
    public function handle(\WP_REST_Request $request): \WP_REST_Response {
        $body = (string) $request->get_body();
        $signature = (string) $request->get_header('X-AIPP-Signature');
        $secret = (string) get_option('aipp_webhook_secret', 'change-me-in-production');

        $expected = hash_hmac('sha256', $body, $secret);

        if (!hash_equals($expected, $signature)) {
            return new \WP_REST_Response([
                'success' => false,
                'error' => 'Invalid webhook signature',
            ], 401);
        }

        $payload = json_decode($body, true);
        if (!is_array($payload)) {
            return new \WP_REST_Response([
                'success' => false,
                'error' => 'Invalid webhook payload',
            ], 400);
        }

        update_option('aipp_last_webhook', wp_json_encode($payload));
        $this->storeOrderEvent($payload);

        return new \WP_REST_Response([
            'success' => true,
        ], 200);
    }

    private function storeOrderEvent($payload): void {
        if (!is_array($payload)) {
            return;
        }

        $orderId = sanitize_text_field((string) ($payload['orderId'] ?? ''));
        if ($orderId === '') {
            return;
        }

        $event = sanitize_text_field((string) ($payload['event'] ?? 'unknown'));
        $history = get_option('aipp_order_events_' . $orderId, []);
        if (!is_array($history)) {
            $history = [];
        }

        $history[] = [
            'event' => $event,
            'payload' => $payload,
            'receivedAt' => current_time('mysql'),
        ];

        if (count($history) > 20) {
            $history = array_slice($history, -20);
        }

        update_option('aipp_order_events_' . $orderId, $history);
    }
}
