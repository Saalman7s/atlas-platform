"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.buildAippWebhookSignature = buildAippWebhookSignature;
exports.verifyAippWebhookSignature = verifyAippWebhookSignature;
const node_crypto_1 = require("node:crypto");
function buildAippWebhookSignature(payload, secret) {
    return (0, node_crypto_1.createHmac)('sha256', secret).update(payload).digest('hex');
}
function verifyAippWebhookSignature(payload, signature, secret) {
    if (!signature) {
        return false;
    }
    const expected = buildAippWebhookSignature(payload, secret);
    const expectedBuffer = Buffer.from(expected, 'utf8');
    const signatureBuffer = Buffer.from(signature, 'utf8');
    if (expectedBuffer.length !== signatureBuffer.length) {
        return false;
    }
    return (0, node_crypto_1.timingSafeEqual)(expectedBuffer, signatureBuffer);
}
//# sourceMappingURL=index.js.map