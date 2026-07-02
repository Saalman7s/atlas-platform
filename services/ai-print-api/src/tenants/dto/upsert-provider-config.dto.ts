import { IsBoolean, IsOptional, IsString } from 'class-validator';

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

  @IsOptional()
  @IsBoolean()
  isEnabled?: boolean;
}
