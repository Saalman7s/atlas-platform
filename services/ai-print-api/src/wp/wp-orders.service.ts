import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { FileType, OrderStatus } from '@prisma/ai-print-client';
import { ALL_SERVICE_TYPES, ServiceType } from '@aipp/core';
import { buildPrompt } from '@aipp/prompt-engine';
import { sendAippWebhook } from '@atlas/wp';
import { createHash } from 'node:crypto';
import { extname } from 'node:path';
import { JobsService } from '../jobs/jobs.service';
import { CreateOrderDto } from '../orders/dto/create-order.dto';
import { OrdersService } from '../orders/orders.service';
import { PricingService } from '../pricing/pricing.service';
import { PrismaService } from '../prisma/prisma.service';
import { MinioService } from '../storage/minio.service';
import { CreateWpOrderDto } from './dto/create-wp-order.dto';

type UploadedImageFile = {
  buffer: Buffer;
  size: number;
  mimetype: string;
  originalname: string;
};

@Injectable()
export class WpOrdersService {
  private readonly logger = new Logger(WpOrdersService.name);

  constructor(
    private readonly ordersService: OrdersService,
    private readonly jobsService: JobsService,
    private readonly prisma: PrismaService,
    private readonly minioService: MinioService,
    private readonly pricingService: PricingService,
  ) {}

  async uploadInputImage(
    tenant: { id: string; slug: string },
    file: UploadedImageFile,
  ) {
    if (!file || !file.buffer || file.size === 0) {
      throw new BadRequestException('Input file is required');
    }

    if (!file.mimetype.startsWith('image/')) {
      throw new BadRequestException('Only image files are allowed');
    }

    const maxUploadBytes = Number(
      process.env['UPLOAD_MAX_FILE_BYTES'] ?? 25 * 1024 * 1024,
    );
    if (file.size > maxUploadBytes) {
      throw new BadRequestException('Input image exceeds upload size limit');
    }

    const sha256 = createHash('sha256').update(file.buffer).digest('hex');
    const existing = await this.prisma.inputFile.findUnique({
      where: {
        tenantId_sha256: {
          tenantId: tenant.id,
          sha256,
        },
      },
    });

    if (existing) {
      return {
        success: true,
        data: {
          reused: true,
          inputFile: {
            id: existing.id,
            mimeType: existing.mimeType,
            sizeBytes: existing.sizeBytes,
            createdAt: existing.createdAt,
          },
        },
      };
    }

    const ext = this.resolveExtension(file.mimetype, file.originalname);
    const objectKey = `${tenant.slug}/inputs/${sha256}.${ext}`;
    const storedObject = await this.minioService.uploadBuffer(
      objectKey,
      file.buffer,
      file.mimetype,
    );

    const inputFile = await this.prisma.inputFile.create({
      data: {
        tenantId: tenant.id,
        bucket: storedObject.bucket,
        key: storedObject.key,
        mimeType: file.mimetype,
        sizeBytes: file.size,
        sha256,
        metadata: {
          originalName: file.originalname,
          uploadedAt: new Date().toISOString(),
        },
      },
    });

    return {
      success: true,
      data: {
        reused: false,
        inputFile: {
          id: inputFile.id,
          mimeType: inputFile.mimeType,
          sizeBytes: inputFile.sizeBytes,
          createdAt: inputFile.createdAt,
        },
      },
    };
  }

  async submitOrder(
    tenant: { id: string; slug: string },
    payload: CreateWpOrderDto,
  ) {
    if (payload.inputFileId) {
      const inputFile = await this.prisma.inputFile.findFirst({
        where: { id: payload.inputFileId, tenantId: tenant.id },
        select: { id: true },
      });

      if (!inputFile) {
        throw new NotFoundException('Input file not found for tenant');
      }
    }

    const createOrderData: CreateOrderDto = {
      tenantSlug: tenant.slug,
      externalId: payload.externalId,
      priority: payload.priority,
      modelTier: payload.modelTier ?? 'standard',
      services: payload.services,
      customPrompt: payload.customPrompt,
      outputCount: payload.outputCount,
      inputFileId: payload.inputFileId,
    };

    const order = await this.ordersService.create(createOrderData);

    const tenantSettings = await this.prisma.tenant.findUnique({
      where: { id: order.tenantId },
      select: { defaultProvider: true },
    });
    const provider = payload.provider ?? tenantSettings?.defaultProvider ?? 'gapgpt';

    // پرووایدر باید همانی باشد که واقعاً job را اجرا می‌کند، وگرنه قیمت
    // نمایش‌داده‌شده با هزینه‌ی واقعی generation (که بعداً از این پرووایدر
    // کسر می‌شود) یکی نیست.
    const pricing = await this.pricingService.calculate({
      tenantId: order.tenantId,
      services: payload.services,
      priority: payload.priority,
      modelTier: payload.modelTier ?? 'standard',
      provider,
      outputCount: payload.outputCount,
      includeHq: true,
    });

    await this.prisma.order.update({
      where: { id: order.id },
      data: {
        totalPrice: pricing.totalPrice,
        pricingDetail: pricing as unknown as object,
      },
    });

    const mappedServices = payload.services
      .map((service) => this.toServiceType(service))
      .filter((service): service is ServiceType => Boolean(service));

    const qualityTier =
      payload.priority === 'URGENT' || payload.modelTier === 'premium'
        ? 'premium'
        : 'standard';

    const prompt = this.buildEditingPrompt(
      mappedServices,
      payload.customPrompt,
      qualityTier,
      payload.inputFileId,
    );

    const job = await this.jobsService.enqueue({
      orderId: order.id,
      provider,
      priority: payload.priority,
      prompt,
      inputFileId: payload.inputFileId,
    });

    return {
      success: true,
      data: {
        orderId: order.id,
        jobId: job.id,
        status: order.status,
        pricing,
        inputFileId: payload.inputFileId,
      },
    };
  }

  async getOrderStatus(tenant: { id: string }, orderId: string) {
    const order = await this.prisma.order.findFirst({
      where: { id: orderId, tenantId: tenant.id },
      include: {
        jobs: {
          orderBy: { createdAt: 'desc' },
          take: 5,
        },
        files: {
          orderBy: { createdAt: 'desc' },
          take: 10,
        },
        inputFile: true,
      },
    });

    if (!order) {
      throw new NotFoundException('Order not found for tenant');
    }

    const filesWithUrl = await Promise.all(
      order.files.map(async (file) => {
        const expirySeconds = file.type === FileType.PRINT_READY ? 15 * 60 : 60 * 60;
        const downloadUrl = await this.minioService.getPresignedUrl(
          file.key,
          expirySeconds,
        );

        return {
          ...file,
          downloadUrl,
          expirySeconds,
        };
      }),
    );

    return {
      success: true,
      data: {
        order: {
          ...order,
          files: filesWithUrl,
        },
      },
    };
  }

  async markPaid(tenant: { id: string }, orderId: string) {
    const order = await this.prisma.order.findFirst({
      where: { id: orderId, tenantId: tenant.id },
      include: { tenant: true },
    });

    if (!order) {
      throw new NotFoundException('Order not found for tenant');
    }

    const alreadyPaid = order.status === OrderStatus.PAID;
    const updated = await this.ordersService.transitionTo(
      order.id,
      OrderStatus.PAID,
      { tenantId: tenant.id },
    );

    if (!alreadyPaid) {
      await this.sendWebhookIfConfigured(
        order.tenant.webhookUrl,
        {
          event: 'paid',
          orderId: order.id,
          externalId: order.externalId,
          at: new Date().toISOString(),
        },
        order.tenant.webhookSecret,
      );
    }

    return {
      success: true,
      data: {
        orderId: order.id,
        status: updated.status,
      },
    };
  }

  async markCompleted(tenant: { id: string }, orderId: string) {
    const updated = await this.ordersService.transitionTo(
      orderId,
      OrderStatus.COMPLETED,
      { tenantId: tenant.id },
    );

    return {
      success: true,
      data: {
        orderId: updated.id,
        status: updated.status,
      },
    };
  }

  async cancelOrder(tenant: { id: string }, orderId: string) {
    const updated = await this.ordersService.transitionTo(
      orderId,
      OrderStatus.CANCELLED,
      { tenantId: tenant.id },
    );

    return {
      success: true,
      data: {
        orderId: updated.id,
        status: updated.status,
      },
    };
  }

  async retryOrder(tenant: { id: string }, orderId: string) {
    const order = await this.prisma.order.findFirst({
      where: { id: orderId, tenantId: tenant.id },
    });

    if (!order) {
      throw new NotFoundException('Order not found for tenant');
    }

    if (order.status !== OrderStatus.FAILED) {
      throw new BadRequestException(
        'Only a FAILED order can be retried',
      );
    }

    const services = Array.isArray(order.services)
      ? (order.services as unknown[]).filter(
          (service): service is string => typeof service === 'string',
        )
      : [];
    const mappedServices = services
      .map((service) => this.toServiceType(service))
      .filter((service): service is ServiceType => Boolean(service));

    const qualityTier =
      order.priority === 'URGENT' || order.modelTier === 'premium'
        ? 'premium'
        : 'standard';

    const prompt = this.buildEditingPrompt(
      mappedServices,
      order.customPrompt ?? undefined,
      qualityTier,
      order.inputFileId ?? undefined,
    );

    const lastJob = await this.prisma.job.findFirst({
      where: { orderId: order.id },
      orderBy: { createdAt: 'desc' },
    });

    const job = await this.jobsService.enqueue({
      orderId: order.id,
      provider: lastJob?.provider ?? undefined,
      priority: order.priority,
      prompt,
      inputFileId: order.inputFileId ?? undefined,
    });

    const updated = await this.ordersService.transitionTo(
      order.id,
      OrderStatus.PROCESSING,
      { tenantId: tenant.id },
    );

    return {
      success: true,
      data: {
        orderId: updated.id,
        jobId: job.id,
        status: updated.status,
      },
    };
  }

  async releaseHq(tenant: { id: string }, orderId: string) {
    const order = await this.prisma.order.findFirst({
      where: { id: orderId, tenantId: tenant.id },
      include: { tenant: true },
    });

    if (!order) {
      throw new NotFoundException('Order not found for tenant');
    }

    // HQ file may only be released after payment. Allow re-release when it is
    // already PRINT_READY (e.g. admin retries a failed download).
    if (
      order.status !== OrderStatus.PAID &&
      order.status !== OrderStatus.PRINT_READY
    ) {
      throw new BadRequestException(
        'Order must be paid before the HQ file can be released',
      );
    }

    const hqFile = await this.prisma.file.findFirst({
      where: {
        orderId: order.id,
        type: FileType.PRINT_READY,
      },
      orderBy: { createdAt: 'desc' },
    });

    if (!hqFile) {
      throw new NotFoundException('HQ file is not ready yet');
    }

    await this.ordersService.transitionTo(order.id, OrderStatus.PRINT_READY, {
      tenantId: tenant.id,
    });

    const downloadUrl = await this.minioService.getPresignedUrl(
      hqFile.key,
      15 * 60,
    );

    await this.sendWebhookIfConfigured(
      order.tenant.webhookUrl,
      {
        event: 'print_ready',
        orderId: order.id,
        externalId: order.externalId,
        downloadUrl,
        at: new Date().toISOString(),
      },
      order.tenant.webhookSecret,
    );

    return {
      success: true,
      data: {
        orderId: order.id,
        status: OrderStatus.PRINT_READY,
        downloadUrl,
      },
    };
  }

  private buildEditingPrompt(
    services: ServiceType[],
    customPrompt: string | undefined,
    qualityTier: 'standard' | 'premium',
    inputFileId: string | undefined,
  ): string {
    const basePrompt = buildPrompt(services, customPrompt, qualityTier);

    if (!inputFileId) {
      return basePrompt;
    }

    return [
      basePrompt,
      'Use the uploaded input image as the source and keep the subject identity.',
      `Input file reference: ${inputFileId}`,
    ].join(' ');
  }

  private resolveExtension(mimeType: string, fileName: string): string {
    const normalizedMime = mimeType.toLowerCase();
    if (normalizedMime === 'image/jpeg') {
      return 'jpg';
    }

    if (normalizedMime === 'image/png') {
      return 'png';
    }

    if (normalizedMime === 'image/webp') {
      return 'webp';
    }

    const extension = extname(fileName).replace('.', '').toLowerCase();
    if (extension.length > 0) {
      return extension;
    }

    return 'jpg';
  }

  private toServiceType(service: string): ServiceType | null {
    const value = service.toLowerCase();

    return ALL_SERVICE_TYPES.includes(value as ServiceType) ? (value as ServiceType) : null;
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
}
