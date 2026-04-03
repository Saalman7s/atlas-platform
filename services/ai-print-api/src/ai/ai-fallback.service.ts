import { Injectable, Logger } from '@nestjs/common';
import {
  AiFallbackService as ProvidersFallbackService,
  ProcessImageInput,
  ProcessImageResult,
} from '@aipp/ai-providers';

@Injectable()
export class AiFallbackService {
  private readonly logger = new Logger(AiFallbackService.name);
  private readonly fallback = new ProvidersFallbackService();

  async processWithFallback(
    preferredProvider: string,
    input: ProcessImageInput,
  ): Promise<ProcessImageResult> {
    const result = await this.fallback.processWithFallback(
      preferredProvider,
      input,
    );

    if (result.provider !== preferredProvider) {
      this.logger.warn(
        `Job ${input.jobId} switched provider from ${preferredProvider} to ${result.provider}`,
      );
    }

    return result;
  }
}
