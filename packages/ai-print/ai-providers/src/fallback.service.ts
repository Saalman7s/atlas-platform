import { AiProvider } from '@aipp/core';
import {
  AiProvider as AiProviderInterface,
  AiProviderName,
  ProcessImageInput,
  ProcessImageResult,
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

  private getProviderOrder(preferredProvider: string): AiProviderInterface[] {
    const normalized = preferredProvider.toLowerCase();
    const primary = this.providers.find((provider) => provider.name === normalized);
    const rest = this.providers.filter((provider) => provider.name !== normalized);

    if (primary) {
      return [primary, ...rest];
    }

    if (normalized === 'standard') {
      return this.reorderByPriority([AiProvider.GEMINI, AiProvider.OPENAI]);
    }

    if (normalized === 'economic') {
      return this.reorderByPriority([AiProvider.GAPGPT, AiProvider.GEMINI]);
    }

    return this.providers;
  }

  private reorderByPriority(priority: AiProviderName[]): AiProviderInterface[] {
    const primaryList = priority
      .map((name) => this.providers.find((provider) => provider.name === name))
      .filter((provider): provider is AiProviderInterface => Boolean(provider));

    const remains = this.providers.filter(
      (provider) => !priority.includes(provider.name),
    );

    return [...primaryList, ...remains];
  }
}
