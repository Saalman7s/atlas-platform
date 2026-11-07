import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Min,
  ValidateNested,
} from 'class-validator';
import { AiRoute } from '@prisma/ai-print-client';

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

  /**
   * Card ۲۶b: an explicit route request, passed straight through to
   * `RouteResolverService.resolveRoute()`'s `requestedRoute` — that service
   * already supported this argument (card ۴); only the DTO/service wiring
   * was missing (`SMO-M11`, card ۱۲'s report). Absent ⇒ today's behaviour,
   * byte for byte (the subject's/workspace's default grant, as before).
   * Present ⇒ honoured ONLY if the subject (or workspace default) holds an
   * active grant for exactly this route — `RouteResolverService` already
   * filters `CLAUDE_CODE_OWNER` out for any non-owner subject before
   * matching, so requesting it as a non-owner or requesting an ungranted
   * route both fall through to the SAME existing `RouteNotAllowedException`
   * (403, `{ error: 'route_not_allowed', reason }`) — no new exception
   * type needed, and no fallback to a different route, ever.
   */
  @IsOptional()
  @IsEnum(AiRoute)
  route?: AiRoute;
}
