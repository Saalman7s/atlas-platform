import { AiProvider } from '@aipp/core';
import {
  AiProvider as AiProviderInterface,
  ProcessImageInput,
  ProcessImageResult,
  ProviderUnavailableError,
  TestConnectionResult,
} from '../interfaces/provider.interface';

export class GeminiProvider implements AiProviderInterface {
  readonly name = AiProvider.GEMINI;
  private readonly model = process.env['GEMINI_MODEL'] ?? 'gemini-2.0-flash';

  isAvailable(tenantApiKey?: string): boolean {
    return Boolean(tenantApiKey) || Boolean(process.env['GEMINI_API_KEY']) || this.allowMock();
  }

  async processImage(input: ProcessImageInput): Promise<ProcessImageResult> {
    if (process.env['GEMINI_FORCE_FAIL'] === 'true') {
      throw new Error('GEMINI_FORCE_FAIL is enabled');
    }

    const apiKey = input.tenantApiKeys?.['gemini'] ?? process.env['GEMINI_API_KEY'];
    const model = input.tenantModels?.['gemini'] ?? this.model;

    if (!apiKey) {
      if (!this.allowMock()) {
        throw new ProviderUnavailableError(this.name, 'GEMINI_API_KEY not set');
      }

      return {
        provider: this.name,
        model: `${model}-mock`,
        externalId: `mock-gemini-${input.jobId}`,
      };
    }

    const url =
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              {
                text: `Create a printable image concept for order ${input.orderId}. Prompt: ${input.prompt}`,
              },
            ],
          },
        ],
      }),
    });

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`Gemini request failed: ${response.status} ${text}`);
    }

    return {
      provider: this.name,
      model,
      externalId: `gemini-${input.jobId}`,
    };
  }

  async testConnection(apiKey: string): Promise<TestConnectionResult> {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`,
      { signal: AbortSignal.timeout(10_000) },
    );

    if (!response.ok) {
      const text = await response.text();
      return { ok: false, message: `${response.status} ${text}` };
    }

    return { ok: true, message: 'اتصال موفق بود' };
  }

  private allowMock(): boolean {
    return process.env['AI_PROVIDER_MOCK'] !== 'false';
  }
}
