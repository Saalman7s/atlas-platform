import {
  Injectable,
  Logger,
  OnApplicationShutdown,
  OnModuleInit,
} from '@nestjs/common';
import { ProcessImageInput } from '@aipp/ai-providers';
import { rasterizeSvg, runImagePipeline } from '@aipp/image-pipeline';
import { sendAippWebhook } from '@atlas/wp';
import { buildRedisConnection } from '@atlas/jobs';
import { FileType, JobStatus, OrderStatus } from '@prisma/ai-print-client';
import { Job, QueueEvents, Worker } from 'bullmq';
import { AiFallbackService } from '../ai/ai-fallback.service';
import { ProviderKeyEncryptionService } from '../common/provider-key-encryption.service';
import { PrismaService } from '../prisma/prisma.service';
import { MinioService } from '../storage/minio.service';
import { IMAGE_JOB_QUEUE_NAME, IMAGE_JOB_QUEUE_PREFIX } from './jobs.constants';
import { JobsService } from './jobs.service';

type ProcessJobPayload = {
  dbJobId: string;
  orderId: string;
  provider?: string;
  prompt: string;
  inputFileId?: string;
};

type UploadedInputFile = {
  id: string;
  tenantId: string;
  bucket: string;
  key: string;
  mimeType: string;
  sizeBytes: number;
  payload: Buffer;
};

@Injectable()
export class JobWorkerService implements OnModuleInit, OnApplicationShutdown {
  private readonly logger = new Logger(JobWorkerService.name);
  private worker: Worker<ProcessJobPayload> | null = null;
  private queueEvents: QueueEvents | null = null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly jobsService: JobsService,
    private readonly aiFallback: AiFallbackService,
    private readonly minioService: MinioService,
    private readonly encryption: ProviderKeyEncryptionService,
  ) {}

  async onModuleInit(): Promise<void> {
    const connection = buildRedisConnection();

    this.queueEvents = new QueueEvents(IMAGE_JOB_QUEUE_NAME, {
      connection,
      prefix: IMAGE_JOB_QUEUE_PREFIX,
    });
    await this.queueEvents.waitUntilReady();

    this.queueEvents.on('completed', ({ jobId }) => {
      this.logger.log(`Queue job completed: ${jobId}`);
    });

    this.queueEvents.on('failed', ({ jobId, failedReason }) => {
      this.logger.error(`Queue job failed: ${jobId}. ${failedReason}`);
    });

    this.worker = new Worker<ProcessJobPayload>(
      IMAGE_JOB_QUEUE_NAME,
      async (job: Job<ProcessJobPayload>) => this.processJob(job),
      {
        connection,
        prefix: IMAGE_JOB_QUEUE_PREFIX,
        concurrency: Number(process.env['JOB_WORKER_CONCURRENCY'] ?? 3),
      },
    );
    await this.worker.waitUntilReady();
  }

  async onApplicationShutdown(): Promise<void> {
    if (this.worker) {
      await this.worker.close();
    }

    if (this.queueEvents) {
      await this.queueEvents.close();
    }

    await this.jobsService.getQueue().close();
    await this.jobsService.getDeadLetterQueue().close();
  }

  private async processJob(job: Job<ProcessJobPayload>): Promise<void> {
    const dbJobId = job.data.dbJobId;

    await this.prisma.job.update({
      where: { id: dbJobId },
      data: {
        status: JobStatus.RUNNING,
        attempts: job.attemptsMade,
        startedAt: new Date(),
        completedAt: null,
        error: null,
      },
    });

    try {
      const order = await this.prisma.order.findUniqueOrThrow({
        where: { id: job.data.orderId },
        include: { tenant: { include: { providerConfigs: true } } },
      });

      await this.prisma.order.update({
        where: { id: order.id },
        data: { status: OrderStatus.PROCESSING },
      });
      await this.sendWebhookIfConfigured(order.tenant.webhookUrl, {
        event: 'processing',
        orderId: order.id,
        externalId: order.externalId,
        jobId: dbJobId,
        at: new Date().toISOString(),
      }, order.tenant.webhookSecret);

      const uploadedInput = await this.loadUploadedInputFile(
        job.data.inputFileId,
        order.tenantId,
      );

      const activeConfigs = order.tenant.providerConfigs.filter((c) => c.isEnabled);
      const tenantApiKeys = Object.fromEntries(
        activeConfigs.map((c) => [c.provider.toLowerCase(), this.encryption.decrypt(c.apiKey)]),
      );
      const isPremium = order.modelTier === 'premium';
      const tenantModels = Object.fromEntries(
        activeConfigs
          .map((c) => {
            const model = isPremium ? (c.premiumModel ?? c.model) : c.model;
            return model ? ([c.provider.toLowerCase(), model] as [string, string]) : null;
          })
          .filter((entry): entry is [string, string] => entry !== null),
      );

      const providerInput: ProcessImageInput = {
        orderId: job.data.orderId,
        jobId: dbJobId,
        prompt: job.data.prompt,
        tenantApiKeys,
        tenantModels,
      };

      if (uploadedInput) {
        providerInput.imageBase64 = toDataUrl(
          uploadedInput.mimeType,
          uploadedInput.payload,
        );
      }

      const providerStartedAt = Date.now();
      const result = await this.aiFallback.processWithFallback(
        job.data.provider ?? 'openai',
        providerInput,
      );
      const providerLatencyMs = Date.now() - providerStartedAt;

      const pipelineInput = await this.resolvePipelineInput(
        result,
        uploadedInput,
        job.data.prompt,
        order.id,
      );
      const pipelineInputFormat = this.detectImageFormat(pipelineInput);

      const pipelineResult = await runImagePipeline({
        original: pipelineInput,
        tenantName: order.tenant.name,
      });

      const prefix = `${order.tenant.slug}/${order.id}`;
      const previewKey = `${prefix}/previews/${dbJobId}.jpg`;
      const printReadyKey = `${prefix}/print-ready/${dbJobId}.tiff`;

      let originalFile: {
        bucket: string;
        key: string;
        mimeType: string;
        sizeBytes: number;
        metadata: { source: string; format?: string; inputFileId?: string };
      };

      if (uploadedInput) {
        originalFile = {
          bucket: uploadedInput.bucket,
          key: uploadedInput.key,
          mimeType: uploadedInput.mimeType,
          sizeBytes: uploadedInput.sizeBytes,
          metadata: {
            source: 'input-upload',
            inputFileId: uploadedInput.id,
          },
        };
      } else {
        const originalKey = `${prefix}/originals/${dbJobId}.${pipelineInputFormat.ext}`;
        const originalObject = await this.minioService.uploadBuffer(
          originalKey,
          pipelineResult.original,
          pipelineInputFormat.mimeType,
        );

        originalFile = {
          bucket: originalObject.bucket,
          key: originalObject.key,
          mimeType: pipelineInputFormat.mimeType,
          sizeBytes: pipelineResult.original.length,
          metadata: {
            source: result.provider,
            format: pipelineInputFormat.ext,
          },
        };
      }

      const previewObject = await this.minioService.uploadBuffer(
        previewKey,
        pipelineResult.preview,
        'image/jpeg',
      );
      const printReadyObject = await this.minioService.uploadBuffer(
        printReadyKey,
        pipelineResult.printReady,
        'image/tiff',
      );

      await this.prisma.file.deleteMany({
        where: {
          orderId: order.id,
          key: {
            in: [originalFile.key, previewObject.key, printReadyObject.key],
          },
        },
      });

      await this.prisma.file.createMany({
        data: [
          {
            orderId: order.id,
            type: FileType.ORIGINAL,
            bucket: originalFile.bucket,
            key: originalFile.key,
            mimeType: originalFile.mimeType,
            sizeBytes: originalFile.sizeBytes,
            metadata: {
              prompt: job.data.prompt,
              ...originalFile.metadata,
              provider: result.provider,
              model: result.model,
              inputFileId: uploadedInput?.id ?? null,
            },
          },
          {
            orderId: order.id,
            type: FileType.PREVIEW,
            bucket: previewObject.bucket,
            key: previewObject.key,
            mimeType: 'image/jpeg',
            sizeBytes: pipelineResult.preview.length,
            metadata: {
              ...pipelineResult.metadata,
              provider: result.provider,
              model: result.model,
              providerLatencyMs,
              inputFileId: uploadedInput?.id ?? null,
            },
          },
          {
            orderId: order.id,
            type: FileType.PRINT_READY,
            bucket: printReadyObject.bucket,
            key: printReadyObject.key,
            mimeType: 'image/tiff',
            sizeBytes: pipelineResult.printReady.length,
            metadata: {
              ...pipelineResult.metadata,
              provider: result.provider,
              model: result.model,
              providerLatencyMs,
              inputFileId: uploadedInput?.id ?? null,
            },
          },
        ],
      });

      await this.prisma.order.update({
        where: { id: order.id },
        data: { status: OrderStatus.PREVIEW_READY },
      });
      const previewDownloadUrl = await this.minioService.getPresignedUrl(
        previewObject.key,
        60 * 60,
      );
      await this.sendWebhookIfConfigured(order.tenant.webhookUrl, {
        event: 'preview_ready',
        orderId: order.id,
        externalId: order.externalId,
        jobId: dbJobId,
        previewUrl: previewDownloadUrl,
        at: new Date().toISOString(),
      }, order.tenant.webhookSecret);

      await this.prisma.job.update({
        where: { id: dbJobId },
        data: {
          status: JobStatus.COMPLETED,
          attempts: job.attemptsMade + 1,
          completedAt: new Date(),
          result: {
            ...result,
            providerLatencyMs,
            inputFileId: uploadedInput?.id,
            cost: this.estimateProviderCost(result.provider, job.data.prompt),
          } as unknown as object,
        },
      });
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown worker error';

      const maxAttempts =
        job.opts.attempts ?? Number(process.env['JOB_ATTEMPTS'] ?? 3);
      const reachedFinalAttempt = job.attemptsMade + 1 >= maxAttempts;

      if (reachedFinalAttempt) {
        await this.jobsService.addToDeadLetterQueue(
          {
            dbJobId,
            orderId: job.data.orderId,
            provider: job.data.provider ?? 'openai',
            prompt: job.data.prompt,
            inputFileId: job.data.inputFileId,
            failedAt: new Date().toISOString(),
            attempts: job.attemptsMade + 1,
            error: errorMessage,
          },
          { jobId: dbJobId },
        );

        await this.prisma.order.update({
          where: { id: job.data.orderId },
          data: { status: OrderStatus.FAILED },
        });
      }

      await this.prisma.job.update({
        where: { id: dbJobId },
        data: {
          status: JobStatus.FAILED,
          attempts: job.attemptsMade + 1,
          completedAt: new Date(),
          error: errorMessage,
        },
      });

      throw error;
    }
  }

  private async sendWebhookIfConfigured(
    webhookUrl: string | null,
    payload: Record<string, unknown>,
    secret: string,
  ): Promise<void> {
    if (!webhookUrl) {
      return;
    }

    const result = await sendAippWebhook(webhookUrl, payload, secret);

    if (result.success) {
      this.logger.log({
        message: 'Webhook delivered: AIPP webhook delivery succeeded',
        event: payload['event'],
        orderId: payload['orderId'],
        status: result.status,
        attempts: result.attempts,
      });
    } else {
      this.logger.error({
        message: 'AIPP webhook delivery failed',
        webhookUrl,
        event: payload['event'],
        orderId: payload['orderId'],
        attempts: result.attempts,
        error: result.error,
      });
    }
  }

  private async loadUploadedInputFile(
    inputFileId: string | undefined,
    tenantId: string,
  ): Promise<UploadedInputFile | null> {
    if (!inputFileId) {
      return null;
    }

    const file = await this.prisma.inputFile.findUnique({
      where: { id: inputFileId },
    });

    if (!file || file.tenantId !== tenantId) {
      throw new Error(`Input file ${inputFileId} not found for tenant`);
    }

    const payload = await this.minioService.getObjectBuffer(file.key);

    return {
      id: file.id,
      tenantId: file.tenantId,
      bucket: file.bucket,
      key: file.key,
      mimeType: file.mimeType,
      sizeBytes: file.sizeBytes,
      payload,
    };
  }

  private async resolvePipelineInput(
    result: { imageBase64?: string; imageUrl?: string },
    uploadedInput: UploadedInputFile | null,
    prompt: string,
    orderId: string,
  ): Promise<Buffer> {
    if (result.imageBase64) {
      return this.decodeBase64Image(result.imageBase64);
    }

    if (result.imageUrl) {
      const response = await fetch(result.imageUrl);
      if (!response.ok) {
        throw new Error(
          `Failed to download provider image: ${response.status} ${response.statusText}`,
        );
      }

      const bytes = await response.arrayBuffer();
      return Buffer.from(bytes);
    }

    if (uploadedInput) {
      return uploadedInput.payload;
    }

    return this.createAiMockImage(prompt, orderId);
  }

  private decodeBase64Image(input: string): Buffer {
    const normalized = input.includes(',') ? input.split(',', 2)[1] : input;

    return Buffer.from(normalized, 'base64');
  }

  private detectImageFormat(input: Buffer): { mimeType: string; ext: string } {
    if (
      input.length > 8 &&
      input[0] === 0x89 &&
      input[1] === 0x50 &&
      input[2] === 0x4e &&
      input[3] === 0x47
    ) {
      return { mimeType: 'image/png', ext: 'png' };
    }

    if (input.length > 3 && input[0] === 0xff && input[1] === 0xd8) {
      return { mimeType: 'image/jpeg', ext: 'jpg' };
    }

    if (
      input.length > 12 &&
      input[0] === 0x52 &&
      input[1] === 0x49 &&
      input[2] === 0x46 &&
      input[3] === 0x46 &&
      input[8] === 0x57 &&
      input[9] === 0x45 &&
      input[10] === 0x42 &&
      input[11] === 0x50
    ) {
      return { mimeType: 'image/webp', ext: 'webp' };
    }

    return { mimeType: 'image/jpeg', ext: 'jpg' };
  }

  private async createAiMockImage(prompt: string, orderId: string): Promise<Buffer> {
    const escaped = prompt
      .slice(0, 100)
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;');

    const svg = `
    <svg width="1400" height="1800" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#2b5876"/>
          <stop offset="100%" stop-color="#4e4376"/>
        </linearGradient>
      </defs>
      <rect width="100%" height="100%" fill="url(#bg)" />
      <text x="70" y="160" font-size="52" fill="#ffffff" font-family="Vazir, sans-serif">
        Order: ${orderId}
      </text>
      <text x="70" y="250" font-size="36" fill="#dbeafe" font-family="Vazir, sans-serif">
        Prompt: ${escaped}
      </text>
    </svg>`;

    // Pipeline steps assume raster input (sharp's CMYK/TIFF export path behaves
    // inconsistently for vector sources) — rasterize the mock before it ever
    // reaches runImagePipeline.
    return rasterizeSvg(Buffer.from(svg));
  }

  private estimateProviderCost(provider: string, prompt: string) {
    const base: Record<string, number> = {
      openai: 4500,
      gemini: 3000,
      gapgpt: 1800,
    };

    const tokenFactor = Math.max(1, Math.ceil(prompt.length / 100));
    const unit = base[provider] ?? 2500;

    return {
      provider,
      unitCostToman: unit,
      tokenFactor,
      totalCostToman: unit * tokenFactor,
    };
  }
}

function toDataUrl(mimeType: string, payload: Buffer): string {
  return `data:${mimeType};base64,${payload.toString('base64')}`;
}
