import { AiProvider } from '@aipp/core';
import {
  AiProvider as AiProviderInterface,
  ProcessImageInput,
  ProcessImageResult,
  ProviderUnavailableError,
} from '../interfaces/provider.interface';

export class OpenAiProvider implements AiProviderInterface {
  readonly name = AiProvider.OPENAI;
  private readonly model = process.env['OPENAI_MODEL'] ?? 'gpt-4o-mini';

  isAvailable(): boolean {
    return Boolean(process.env['OPENAI_API_KEY']) || this.allowMock();
  }

  async processImage(input: ProcessImageInput): Promise<ProcessImageResult> {
    if (process.env['OPENAI_FORCE_FAIL'] === 'true') {
      throw new Error('OPENAI_FORCE_FAIL is enabled');
    }

    if (!process.env['OPENAI_API_KEY']) {
      if (!this.allowMock()) {
        throw new ProviderUnavailableError(this.name, 'OPENAI_API_KEY not set');
      }

      return {
        provider: this.name,
        model: `${this.model}-mock`,
        externalId: `mock-openai-${input.jobId}`,
      };
    }

    const response = await fetch('https://api.openai.com/v1/responses', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env['OPENAI_API_KEY']}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: this.model,
        input: `Create a printable image concept for order ${input.orderId}. Prompt: ${input.prompt}`,
      }),
    });

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`OpenAI request failed: ${response.status} ${text}`);
    }

    const payload = (await response.json()) as { id?: string };

    return {
      provider: this.name,
      model: this.model,
      externalId: payload.id ?? `openai-${input.jobId}`,
    };
  }

  private allowMock(): boolean {
    return process.env['AI_PROVIDER_MOCK'] !== 'false';
  }
}
