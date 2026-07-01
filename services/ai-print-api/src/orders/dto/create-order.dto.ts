import { Priority } from '@prisma/ai-print-client';
import {
  IsArray,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';

export class CreateOrderDto {
  @IsOptional()
  @IsString()
  tenantSlug?: string;

  @IsOptional()
  @IsString()
  externalId?: string;

  @IsOptional()
  @IsEnum(Priority)
  priority?: Priority;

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
  outputCount?: number;

  @IsOptional()
  @IsString()
  modelTier?: string;

  @IsOptional()
  @IsString()
  inputFileId?: string;
}
