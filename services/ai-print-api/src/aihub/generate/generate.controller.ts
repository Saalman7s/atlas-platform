import { Body, Controller, Headers, HttpCode, HttpStatus, Post, UseGuards } from '@nestjs/common';
import { TenantAuthGuard } from '../../auth/tenant-auth.guard';
import { AuthTenant, CurrentTenant } from '../../auth/current-tenant.decorator';
import { GenerateDto } from './dto/generate.dto';
import { GenerateService } from './generate.service';

/**
 * `POST /v1/generate` (card ۴ — the gateway contract adopted whole from
 * phase-0 card ۱۰ / `data-model-extraction.md` §۸-۴). No global prefix is
 * set in `main.ts`, so `@Controller('v1')` + `@Post('generate')` is the
 * literal route, matching the contract's `{AI_HUB_BASE_URL}/v1/generate`
 * exactly (`AiController`'s `api/v1/ai` prefix is THAT controller's own
 * choice, not a convention this route has to follow).
 *
 * Auth: `TenantAuthGuard` + `CurrentTenant`, copied verbatim per the card —
 * not rewritten.
 *
 * ⚠️ `X-Atlas-Subject` is NOT part of the header list `data-model-
 * extraction.md` §۸-۴ documents (`Authorization`, `X-Atlas-App`,
 * `X-Atlas-Workspace`, `Idempotency-Key` only) — added here because the
 * card's own `must:` list requires "pass subjectRef through to card ۳'s
 * resolver", and `AiRouteGrant` is keyed on `(tenantId, subjectRef, route)`.
 * Without SOME way to carry a per-user identity on the request, every
 * `AiRouteGrant` row with a non-null `subjectRef` — including the entire
 * `CLAUDE_CODE_OWNER` forged-request-gets-403 story — would be unreachable
 * dead code: resolution would always fall through to the workspace-default
 * grant. This is safe to add outside the documented header list because
 * the gateway is called server-to-server only, never from a browser
 * (`CHAT_GATEWAY_PLAN.md` §۱) — `main.ts`'s CORS `allowedHeaders` governs
 * what a BROWSER preflight allows, not what a server client may send, so
 * this header needs no CORS change. Optional and additive: omit it and the
 * call resolves to the workspace default, same as before this existed.
 */
@Controller('v1')
export class GenerateController {
  constructor(private readonly generateService: GenerateService) {}

  @UseGuards(TenantAuthGuard)
  @Post('generate')
  // The documented contract's success response is 200, not Nest's POST
  // default of 201 — `data-model-extraction.md` §۸-۴ shows "پاسخ ۲۰۰" for
  // both a real call and estimateOnly.
  @HttpCode(HttpStatus.OK)
  async generate(
    @CurrentTenant() tenant: AuthTenant,
    @Body() body: GenerateDto,
    @Headers('idempotency-key') idempotencyKey?: string,
    @Headers('x-atlas-subject') subjectRef?: string,
  ): Promise<Record<string, unknown>> {
    return this.generateService.generate({
      tenant,
      body,
      idempotencyKey: idempotencyKey ?? null,
      subjectRef: subjectRef ?? null,
    });
  }
}
