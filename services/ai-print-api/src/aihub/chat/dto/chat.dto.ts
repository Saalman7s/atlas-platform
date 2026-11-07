import { Type } from 'class-transformer';
import { IsEnum, IsIn, IsInt, IsOptional, IsString, Min, ValidateNested } from 'class-validator';
import { AiRoute } from '@prisma/ai-print-client';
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

  /**
   * Overloaded per route (card ۱۸): for `CLAUDE_CODE_OWNER` this is the
   * STATION id (the app's `ChatConversation.model`, e.g. `"saeed"`/
   * `"redman"`) — route ۱ has exactly one real model (the Claude Code CLI
   * itself), so this field was free to repurpose; `chargeSuccess`'s
   * `UsageRecord.model` column never feeds a price lookup for this route
   * (confirmed: `metering.service.ts`'s `CLAUDE_CODE_OWNER` branch is
   * nominal-cost-only), so the repurposing has zero billing side effect,
   * only a (better) reporting label. Every OTHER route ignores this field
   * entirely — unlike `providerSessionId` above, there is no plan to
   * formalise it onto `contract.ts`'s `AiHubGenerateRequest` as anything
   * other than the `model` field it already is.
   */
  @IsOptional()
  @IsString()
  model?: string;

  /**
   * Card ۲۶b: same field, same reasoning, as `GenerateDto.route` — see that
   * class's doc comment. The conversation's locked-at-creation route, sent
   * on every message by the app (`hub-client.ts`'s `sendChatMessage`);
   * absent ⇒ today's behaviour unchanged.
   */
  @IsOptional()
  @IsEnum(AiRoute)
  route?: AiRoute;
}

export { ChatMessageDto, GenerateInputDto };
