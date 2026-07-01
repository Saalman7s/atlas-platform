import { Priority } from '@prisma/ai-print-client';
import { AiProvider } from '@aipp/core';
import {
  IsArray,
  IsEnum,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';

/** Single source of truth for valid providers — the real AI providers. */
const ALLOWED_PROVIDERS = Object.values(AiProvider);

export class CreateWpOrderDto {
  @IsOptional()
  @IsString()
  externalId?: string;

  @IsArray()
  @IsString({ each: true })
  services: string[] = [];

  @IsOptional()
  @IsString()
  customPrompt?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(10)
  outputCount = 1;

  @IsOptional()
  @IsIn(ALLOWED_PROVIDERS)
  provider?: string;

  @IsOptional()
  @IsEnum(Priority)
  priority?: Priority;

  @IsOptional()
  @IsIn(['standard', 'premium'])
  modelTier?: 'standard' | 'premium';

  @IsOptional()
  @IsString()
  inputFileId?: string;
}
