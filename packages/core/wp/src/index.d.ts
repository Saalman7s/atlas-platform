export declare function buildAippWebhookSignature(payload: string, secret: string): string;
export declare function verifyAippWebhookSignature(payload: string, signature: string, secret: string): boolean;
