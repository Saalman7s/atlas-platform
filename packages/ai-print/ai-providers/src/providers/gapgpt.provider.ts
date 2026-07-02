import { AiProvider } from '@aipp/core';
import {
  AiProvider as AiProviderInterface,
  ProcessImageInput,
  ProcessImageResult,
  ProviderUnavailableError,
  TestConnectionResult,
} from '../interfaces/provider.interface';

type GapGptImageResponse = {
  created?: number;
  data?: Array<{ b64_json?: string; url?: string }>;
};

export class GapGptProvider implements AiProviderInterface {
  readonly name = AiProvider.GAPGPT;
  private readonly model = process.env['GAPGPT_MODEL'] ?? 'flux-1-schnell';
  private readonly imageSize = process.env['GAPGPT_IMAGE_SIZE'] ?? '512x512';
  private readonly baseUrls = this.resolveBaseUrls();

  isAvailable(tenantApiKey?: string): boolean {
    return (
      (Boolean(tenantApiKey) || Boolean(process.env['GAPGPT_API_KEY'])) &&
      Boolean(process.env['GAPGPT_BASE_URL'])
    ) || this.allowMock();
  }

  async processImage(input: ProcessImageInput): Promise<ProcessImageResult> {
    const apiKey = input.tenantApiKeys?.['gapgpt'] ?? process.env['GAPGPT_API_KEY'];
    const model = input.tenantModels?.['gapgpt'] ?? this.model;

    if (!apiKey) {
      if (!this.allowMock()) {
        throw new ProviderUnavailableError(
          this.name,
          'GAPGPT_API_KEY is missing',
        );
      }

      return {
        provider: this.name,
        model: `${model}-mock`,
        externalId: `mock-gapgpt-${input.jobId}`,
      };
    }

    const errors: string[] = [];
    for (const baseUrl of this.baseUrls) {
      try {
        const payload = await this.requestBestEffortImage(
          baseUrl,
          apiKey,
          input,
          model,
        );

        const item = payload.data?.[0];
        if (!item?.b64_json && !item?.url) {
          errors.push(`${baseUrl}: no image payload`);
          continue;
        }

        return {
          provider: this.name,
          model,
          externalId: `gapgpt-${payload.created ?? input.jobId}`,
          imageBase64: item.b64_json,
          imageUrl: item.url,
        };
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        errors.push(`${baseUrl}: ${message}`);
      }
    }

    throw new Error(`GapGPT request failed on all endpoints. ${errors.join(' | ')}`);
  }

  private async requestBestEffortImage(
    baseUrl: string,
    apiKey: string,
    input: ProcessImageInput,
    model: string,
  ): Promise<GapGptImageResponse> {
    if (!input.imageBase64) {
      return this.requestImageGeneration(baseUrl, apiKey, input.prompt, model);
    }

    try {
      return await this.requestImageEdit(
        baseUrl,
        apiKey,
        input.prompt,
        input.imageBase64,
        model,
      );
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      if (!this.canFallbackToGeneration(message)) {
        throw error;
      }

      return this.requestImageGeneration(baseUrl, apiKey, input.prompt, model);
    }
  }

  private canFallbackToGeneration(errorMessage: string): boolean {
    const normalized = errorMessage.toLowerCase();
    return (
      normalized.includes('404') ||
      normalized.includes('not found') ||
      normalized.includes('unsupported') ||
      normalized.includes('not support') ||
      normalized.includes('invalid image') ||
      normalized.includes('multipart')
    );
  }

  async testConnection(apiKey: string): Promise<TestConnectionResult> {
    const errors: string[] = [];
    for (const baseUrl of this.baseUrls) {
      try {
        const response = await fetch(`${baseUrl}/models`, {
          headers: { Authorization: `Bearer ${apiKey}` },
          signal: AbortSignal.timeout(10_000),
        });

        if (!response.ok) {
          const text = await response.text();
          errors.push(`${baseUrl}: ${response.status} ${text}`);
          continue;
        }

        return { ok: true, message: 'اتصال موفق بود' };
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        errors.push(`${baseUrl}: ${message}`);
      }
    }

    return { ok: false, message: errors.join(' | ') };
  }

  private allowMock(): boolean {
    return process.env['AI_PROVIDER_MOCK'] !== 'false';
  }

  private resolveBaseUrls(): string[] {
    const raw = process.env['GAPGPT_BASE_URLS'];
    if (raw && raw.trim().length > 0) {
      return raw
        .split(',')
        .map((item) => normalizeBaseUrl(item))
        .filter((item, index, arr) => item.length > 0 && arr.indexOf(item) === index);
    }

    const primary = normalizeBaseUrl(
      process.env['GAPGPT_BASE_URL'] ?? 'https://api.gapapi.com/v1',
    );
    const fallback = normalizeBaseUrl('https://api.gapgpt.app/v1');
    return primary === fallback ? [primary] : [primary, fallback];
  }

  private async requestImageGeneration(
    baseUrl: string,
    apiKey: string,
    prompt: string,
    model: string,
  ): Promise<GapGptImageResponse> {
    const response = await fetch(`${baseUrl}/images/generations`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        prompt,
        size: this.imageSize,
      }),
      signal: AbortSignal.timeout(
        Number(process.env['GAPGPT_TIMEOUT_MS'] ?? 25_000),
      ),
    });

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`${response.status} ${text}`);
    }

    return (await response.json()) as GapGptImageResponse;
  }

  private async requestImageEdit(
    baseUrl: string,
    apiKey: string,
    prompt: string,
    imageBase64: string,
    model: string,
  ): Promise<GapGptImageResponse> {
    const decoded = decodeImageBase64(imageBase64);
    const imageBytes = Uint8Array.from(decoded.buffer);
    const body = new FormData();
    body.append('model', model);
    body.append('prompt', prompt);
    body.append('size', this.imageSize);
    body.append(
      'image',
      new Blob([imageBytes], { type: decoded.mimeType }),
      `input.${decoded.ext}`,
    );

    const response = await fetch(`${baseUrl}/images/edits`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
      },
      body,
      signal: AbortSignal.timeout(
        Number(process.env['GAPGPT_TIMEOUT_MS'] ?? 25_000),
      ),
    });

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`${response.status} ${text}`);
    }

    return (await response.json()) as GapGptImageResponse;
  }
}

function normalizeBaseUrl(baseUrl: string): string {
  const trimmed = baseUrl.trim().replace(/\/+$/, '');
  if (trimmed.endsWith('/v1')) {
    return trimmed;
  }

  return `${trimmed}/v1`;
}

function decodeImageBase64(input: string): {
  buffer: Buffer;
  mimeType: string;
  ext: string;
} {
  const match = input.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (match) {
    const mimeType = match[1];
    const ext = extensionFromMime(mimeType);
    return {
      buffer: Buffer.from(match[2], 'base64'),
      mimeType,
      ext,
    };
  }

  return {
    buffer: Buffer.from(input, 'base64'),
    mimeType: 'image/png',
    ext: 'png',
  };
}

function extensionFromMime(mimeType: string): string {
  if (mimeType === 'image/jpeg') {
    return 'jpg';
  }

  if (mimeType === 'image/webp') {
    return 'webp';
  }

  return 'png';
}
