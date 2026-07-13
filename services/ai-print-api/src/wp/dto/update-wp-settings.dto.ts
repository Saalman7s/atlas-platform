import { IsNumber, IsOptional, IsPositive, IsString } from 'class-validator';

export class UpdateWpSettingsDto {
  @IsString()
  provider: string;

  @IsString()
  apiKey: string;

  @IsOptional()
  @IsString()
  standardModel?: string;

  @IsOptional()
  @IsString()
  premiumModel?: string;

  /** USD cost per generated image with `standardModel` — see pricing.service.ts. */
  @IsOptional()
  @IsNumber()
  @IsPositive()
  costUsdStandard?: number;

  /** USD cost per generated image with `premiumModel`. */
  @IsOptional()
  @IsNumber()
  @IsPositive()
  costUsdPremium?: number;
}
