import { IsBoolean, IsOptional, IsString } from 'class-validator';

export class UpsertProviderConfigDto {
  @IsString()
  apiKey: string;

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
