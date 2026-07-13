import { IsBoolean, IsNumber, IsOptional, IsPositive, IsString } from 'class-validator';

export class UpsertProviderConfigDto {
  /** Optional on update: omit to keep the existing encrypted key unchanged (e.g. toggling isEnabled). */
  @IsOptional()
  @IsString()
  apiKey?: string;

  @IsOptional()
  @IsString()
  model?: string;

  @IsOptional()
  @IsString()
  premiumModel?: string;

  /** USD cost per generated image with `model` (standard tier) — see pricing.service.ts. */
  @IsOptional()
  @IsNumber()
  @IsPositive()
  costUsdStandard?: number;

  /** USD cost per generated image with `premiumModel`. */
  @IsOptional()
  @IsNumber()
  @IsPositive()
  costUsdPremium?: number;

  @IsOptional()
  @IsBoolean()
  isEnabled?: boolean;
}
