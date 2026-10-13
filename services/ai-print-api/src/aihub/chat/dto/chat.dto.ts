import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Min, ValidateNested } from 'class-validator';
import { ChatMessageDto, GenerateInputDto } from '../../generate/dto/generate.dto';

/**
 * `POST /v1/chat` request body (card ۵). Deliberately the SAME validated
 * shape as `GenerateDto` (card ۴) minus `estimateOnly` (meaningless for a
 * stream — there is no "price only" SSE response) — reusing
 * `ChatMessageDto`/`GenerateInputDto` directly from `generate/dto/
 * generate.dto.ts` rather than retyping them, per the card's "same DTO
 * validation shape" instruction and the worker contract's "copy, don't
 * retype" rule. `main.ts`'s global `ValidationPipe({ whitelist: true })`
 * strips anything not decorated here, same trap as card ۴.
 */
export class ChatDto {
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

  /**
   * Opaque provider-side conversation handle (e.g. the Claude Code CLI's
   * `--resume <sid>`, card ۷). The gateway is stateless (CHAT_GATEWAY_PLAN.md
   * §۱) — this is accepted here and passed through to the adapter request
   * verbatim, never read, never persisted, never validated beyond "is a
   * string". Formalised as a real field on `contract.ts`'s
   * `AiHubGenerateRequest` by card ۷ (card ۵ shipped this DTO field before
   * any adapter needed the typed version, and carried it through as a
   * duck-typed property in the meantime — see `chat.service.ts`).
   */
  @IsOptional()
  @IsString()
  providerSessionId?: string;
}

export { ChatMessageDto, GenerateInputDto };
