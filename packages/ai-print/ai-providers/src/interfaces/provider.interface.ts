import { AiProvider as AiProviderEnum } from '@aipp/core';

export type AiProviderName = `${AiProviderEnum}`;

export type ProcessImageInput = {
  prompt: string;
  orderId: string;
  jobId: string;
  imageBase64?: string;
  imageUrl?: string;
  tenantApiKeys?: Partial<Record<string, string>>;
  tenantModels?: Partial<Record<string, string>>;
};

export type ProcessImageResult = {
  provider: AiProviderName;
  model: string;
  externalId: string;
  imageUrl?: string;
  imageBase64?: string;
};

export type TestConnectionResult = {
  ok: boolean;
  message: string;
};

export interface AiProvider {
  readonly name: AiProviderName;
  isAvailable(tenantApiKey?: string): boolean;
  processImage(input: ProcessImageInput): Promise<ProcessImageResult>;
  testConnection(apiKey: string): Promise<TestConnectionResult>;
}

export class ProviderUnavailableError extends Error {
  constructor(provider: string, reason: string) {
    super(`${provider} unavailable: ${reason}`);
  }
}
