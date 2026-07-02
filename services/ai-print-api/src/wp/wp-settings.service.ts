import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ProviderKeyEncryptionService } from '../common/provider-key-encryption.service';
import { UpdateWpSettingsDto } from './dto/update-wp-settings.dto';

@Injectable()
export class WpSettingsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly encryption: ProviderKeyEncryptionService,
  ) {}

  async updateProviderSettings(
    tenantId: string,
    dto: UpdateWpSettingsDto,
  ) {
    const apiKey = this.encryption.encrypt(dto.apiKey);
    await this.prisma.tenantProviderConfig.upsert({
      where: { tenantId_provider: { tenantId, provider: dto.provider } },
      create: {
        tenantId,
        provider: dto.provider,
        apiKey,
        model: dto.standardModel ?? null,
        premiumModel: dto.premiumModel ?? null,
        isEnabled: true,
      },
      update: {
        apiKey,
        model: dto.standardModel ?? undefined,
        premiumModel: dto.premiumModel ?? undefined,
        isEnabled: true,
      },
    });

    await this.prisma.tenant.update({
      where: { id: tenantId },
      data: { defaultProvider: dto.provider },
    });

    return { success: true, data: { provider: dto.provider } };
  }

  async getProviderSettings(tenantId: string) {
    const [tenant, configs] = await Promise.all([
      this.prisma.tenant.findUnique({
        where: { id: tenantId },
        select: { defaultProvider: true },
      }),
      this.prisma.tenantProviderConfig.findMany({
        where: { tenantId },
        select: { provider: true, model: true, premiumModel: true, isEnabled: true },
      }),
    ]);

    return {
      success: true,
      data: {
        defaultProvider: tenant?.defaultProvider ?? 'gapgpt',
        providers: configs,
      },
    };
  }
}
