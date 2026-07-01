import { AiProvider } from '@aipp/core';
import { IsBoolean, IsIn, IsOptional, IsString } from 'class-validator';

const ALLOWED_PROVIDERS = Object.values(AiProvider);

export class UpdateTenantDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  webhookUrl?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsIn(ALLOWED_PROVIDERS)
  defaultProvider?: string;
}
