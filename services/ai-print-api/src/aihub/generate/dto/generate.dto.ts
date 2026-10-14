import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Min,
  ValidateNested,
} from 'class-validator';

/**
 * ⚠️ `main.ts` sets `ValidationPipe({ whitelist: true })` globally (card ۴'s
 * explicit trap): any property without a validation decorator is STRIPPED
 * before the controller ever sees it. `input` is a nested plain object
 * (`{ messages: [...] }`), so it needs its own decorated shape here —
 * `@IsObject()` alone would survive whitelist stripping at the top level,
 * but `GenerateInputDto` + `@ValidateNested()` + `@Type()` is used instead
 * because it actually validates `messages[].role`/`content`, not just
 * "is an object". The acceptance test proves this file did its job: an
 * `estimateOnly` call's echoed text must contain the literal message text.
 */
export class ChatMessageDto {
  @IsIn(['user', 'assistant', 'system'])
  role!: 'user' | 'assistant' | 'system';

  @IsString()
  content!: string;
}

export class GenerateInputDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ChatMessageDto)
  messages!: ChatMessageDto[];
}

export class GenerateDto {
  @IsString()
  feature!: string;

  @IsOptional()
  @IsString()
  unit?: string;

  @IsOptional()
  @IsIn(['standard', 'premium'])
  modelTier?: 'standard' | 'premium';

  @ValidateNested()
  @Type(() => GenerateInputDto)
  input!: GenerateInputDto;

  @IsOptional()
  @IsInt()
  @Min(1)
  maxOutputTokens?: number;

  @IsOptional()
  @IsBoolean()
  estimateOnly?: boolean;

  /** Same overload as `ChatDto.model` (card ۱۸) — see that field's doc
   * comment. For `CLAUDE_CODE_OWNER` this is the station id; every other
   * route ignores it. */
  @IsOptional()
  @IsString()
  model?: string;
}
