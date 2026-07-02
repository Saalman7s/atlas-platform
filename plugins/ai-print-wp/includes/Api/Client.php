<?php

namespace AIPP\Api;

class Client {
    private const DEFAULT_DOCKER_API_URL = 'http://ai-print-api:4010';

    private string $baseUrl;
    private string $token;

    public function __construct() {
        $this->baseUrl = rtrim((string) get_option('aipp_api_url', self::DEFAULT_DOCKER_API_URL), '/');
        $this->token = (string) get_option('aipp_api_token', '');
    }

    public function submitOrder(array $payload): array {
        return $this->request('POST', '/api/v1/orders', $payload);
    }

    public function uploadInputImage(string $filePath, string $mimeType, string $fileName): array {
        if (!file_exists($filePath)) {
            return [
                'success' => false,
                'error' => 'Input file not found on server',
            ];
        }

        $payload = file_get_contents($filePath);
        if ($payload === false) {
            return [
                'success' => false,
                'error' => 'Unable to read input file',
            ];
        }

        $boundary = '----aipp-' . wp_generate_password(16, false, false);
        $multipartBody = '';
        $multipartBody .= '--' . $boundary . "\r\n";
        $multipartBody .= 'Content-Disposition: form-data; name="file"; filename="' . $fileName . '"' . "\r\n";
        $multipartBody .= 'Content-Type: ' . $mimeType . "\r\n\r\n";
        $multipartBody .= $payload . "\r\n";
        $multipartBody .= '--' . $boundary . "--\r\n";

        $args = [
            'method' => 'POST',
            'headers' => [
                'Authorization' => 'Bearer ' . $this->token,
                'Content-Type' => 'multipart/form-data; boundary=' . $boundary,
            ],
            'timeout' => 40,
            'body' => $multipartBody,
        ];

        $response = wp_remote_post($this->baseUrl . '/api/v1/orders/upload', $args);
        return $this->normalizeResponse($response);
    }

    public function getOrderStatus(string $orderId): array {
        return $this->request('GET', '/api/v1/orders/' . rawurlencode($orderId));
    }

    public function markPaid(string $orderId): array {
        return $this->request('POST', '/api/v1/orders/' . rawurlencode($orderId) . '/paid');
    }

    public function releaseHQ(string $orderId): array {
        return $this->request('POST', '/api/v1/orders/' . rawurlencode($orderId) . '/release');
    }

    public function markCompleted(string $orderId): array {
        return $this->request('POST', '/api/v1/orders/' . rawurlencode($orderId) . '/complete');
    }

    /**
     * @param string[] $services
     */
    public function calculatePricing(array $services, string $modelTier, int $outputCount): array {
        $query = http_build_query([
            'services' => implode(',', $services),
            'modelTier' => $modelTier,
            'outputCount' => $outputCount,
        ]);

        return $this->request('GET', '/api/v1/pricing/calculate?' . $query);
    }

    public function testConnection(): array {
        $health = $this->request('GET', '/api/v1/health/live');
        if (!$health['success']) {
            return $health;
        }

        if ($this->token === '') {
            return [
                'success' => true,
                'status' => 200,
                'data' => [
                    'message' => 'API is reachable but token is not configured yet.',
                    'health' => $health['data'] ?? [],
                ],
            ];
        }

        $auth = $this->request('GET', '/api/v1/auth/test');

        return [
            'success' => !empty($auth['success']),
            'status' => (int) ($auth['status'] ?? 500),
            'data' => [
                'health' => $health['data'] ?? [],
                'auth' => $auth['data'] ?? [],
            ],
        ];
    }

    private function request(string $method, string $path, ?array $body = null): array {
        $args = [
            'method' => $method,
            'headers' => [
                'Authorization' => 'Bearer ' . $this->token,
                'Content-Type' => 'application/json',
            ],
            'timeout' => 20,
        ];

        if ($body !== null) {
            $args['body'] = wp_json_encode($body);
        }

        $response = wp_remote_request($this->baseUrl . $path, $args);
        return $this->normalizeResponse($response);
    }

    /**
     * Backend envelope is `{ success, data }` (see B2-6). Unwraps the
     * backend's own `data` field here so every call site can read
     * `$response['data']['...']` directly instead of double-nesting under
     * a generic HTTP-body wrapper.
     */
    private function normalizeResponse($response): array {
        if (is_wp_error($response)) {
            return [
                'success' => false,
                'error' => $response->get_error_message(),
            ];
        }

        $code = (int) wp_remote_retrieve_response_code($response);
        $rawBody = (string) wp_remote_retrieve_body($response);
        $decoded = json_decode($rawBody, true);
        $body = is_array($decoded) ? $decoded : ['raw' => $rawBody];

        $httpOk = $code >= 200 && $code < 300;
        $backendSuccess = array_key_exists('success', $body) ? (bool) $body['success'] : $httpOk;
        $data = array_key_exists('data', $body) ? $body['data'] : $body;

        return [
            'success' => $httpOk && $backendSuccess,
            'status' => $code,
            'data' => is_array($data) ? $data : ['raw' => $data],
        ];
    }
}
