import { IsOptional, IsString } from 'class-validator';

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
}
