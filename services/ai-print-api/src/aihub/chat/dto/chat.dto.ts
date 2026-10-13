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
   * string". `contract.ts`'s `AiHubGenerateRequest` has no field for it
   * (card ۴ shipped before this existed) — `chat.service.ts` attaches it to
   * the adapter request as an additive, duck-typed property instead of
   * editing that file. See the note in `chat.service.ts` and this card's
   * report for why that is a gap for card ۷/۱۱/۱۲ to close properly, not a
   * thing this card can fix inside its own paths.
   */
  @IsOptional()
  @IsString()
  providerSessionId?: string;
}

export { ChatMessageDto, GenerateInputDto };
