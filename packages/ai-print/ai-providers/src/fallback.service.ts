import { AiProvider } from '@aipp/core';
import {
  AiProvider as AiProviderInterface,
  AiProviderName,
  ProcessImageInput,
  ProcessImageResult,
  TestConnectionResult,
} from './interfaces/provider.interface';
import { GapGptProvider } from './providers/gapgpt.provider';
import { GeminiProvider } from './providers/gemini.provider';
import { OpenAiProvider } from './providers/openai.provider';

export class AiFallbackService {
  private readonly providers: AiProviderInterface[] = [
    new OpenAiProvider(),
    new GeminiProvider(),
    new GapGptProvider(),
  ];

  async processWithFallback(
    preferredProvider: string,
    input: ProcessImageInput,
  ): Promise<ProcessImageResult> {
    const orderedProviders = this.getProviderOrder(preferredProvider);
    const errors: string[] = [];

    for (const provider of orderedProviders) {
      const tenantApiKey = input.tenantApiKeys?.[provider.name];
      if (!provider.isAvailable(tenantApiKey)) {
        errors.push(`${provider.name}: not available`);
        continue;
      }

      try {
        return await provider.processImage(input);
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        errors.push(`${provider.name}: ${message}`);
      }
    }

    throw new Error(`All providers failed. ${errors.join(' | ')}`);
  }

  async testConnection(
    provider: string,
    apiKey: string,
  ): Promise<TestConnectionResult> {
    const normalized = provider.toLowerCase();
    const instance = this.providers.find((p) => p.name === normalized);
    if (!instance) {
      return { ok: false, message: `Unknown provider: ${provider}` };
    }

    return instance.testConnection(apiKey);
  }

  private getProviderOrder(preferredProvider: string): AiProviderInterface[] {
    const normalized = preferredProvider.toLowerCase();
    const primary = this.providers.find((provider) => provider.name === normalized);

    if (primary) {
      const rest = this.providers.filter((provider) => provider.name !== normalized);
      return [primary, ...rest];
    }

    return this.providers;
  }
}
