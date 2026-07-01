import { Priority } from '@prisma/ai-print-client';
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
  @IsString()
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
