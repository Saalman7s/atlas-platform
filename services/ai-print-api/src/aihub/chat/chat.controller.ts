import { Body, Controller, Headers, HttpCode, HttpStatus, Req, RequestMethod, Sse, UseGuards } from '@nestjs/common';
import type { IncomingMessage } from 'node:http';
import { Observable } from 'rxjs';
import { MessageEvent } from '@nestjs/common';
import { TenantAuthGuard } from '../../auth/tenant-auth.guard';
import { AuthTenant, CurrentTenant } from '../../auth/current-tenant.decorator';
import { ChatDto } from './dto/chat.dto';
import { ChatService } from './chat.service';

/**
 * `POST /v1/chat` (card ۵). Same controller shape as `GenerateController`
 * (card ۴) — `@Controller('v1')`, `TenantAuthGuard` + `CurrentTenant`, the
 * additive `X-Atlas-Subject` header (see that controller's doc comment for
 * why it is safe outside the documented header list and why CORS
 * `allowedHeaders` is untouched) — except the response is a Server-Sent
 * Events stream instead of one JSON body.
 *
 * `@Sse()` defaults to `GET`; `{ method: RequestMethod.POST }` overrides
 * that (the literal key Nest's decorator reads is `'method'`, which is
 * `RequestMethod.POST`'s metadata key — passing it as a plain object
 * property avoids importing the internal `METHOD_METADATA` constant from
 * `@nestjs/common/constants`, which is not part of the package's public
 * `index.d.ts` export surface). Same trap `GenerateController` already
 * documents: Nest's default status for a POST handler is `201`, not `200`
 * — confirmed to apply to `@Sse()` too (measured: without `@HttpCode`, a
 * real stream came back `201`), so `@HttpCode(HttpStatus.OK)` is required
 * here exactly as it is there, for the same documented-contract reason
 * (`data-model-extraction.md` §۸-۴ shows ۲۰۰ for this family of endpoints).
 * Nest's SSE writer
 * (`RouterResponseController.sse()`) defers committing
 * `Content-Type: text/event-stream` until the controller method's promise
 * resolves to an `Observable` — a thrown `HttpException` before that point
 * (quota/cap pre-checks, route resolution, the route-۱ concurrency lock)
 * is handled by the ordinary exception filter as plain JSON, never as an
 * SSE `error` event. See `chat.service.ts` for exactly where that line is.
 *
 * 🔴 `@Req()` is injected ONLY to hand `request.socket` to `ChatService` for
 * disconnect detection — measured, while building this card, that Nest's
 * own SSE writer (`RouterResponseController.sse()`, `@nestjs/core`) wires
 * `request.on('close', ...)` to unsubscribe the Observable, but in this
 * app that event never fires on an actual client disconnect (a raw
 * `http.createServer` reproduction fired it in ~2ms; through this app's
 * Express + Nest + ValidationPipe stack it did not fire at all — the
 * stream ran to full natural completion regardless, confirmed by a
 * temporary diagnostic log and matching timestamps). `request.socket`'s
 * own `'close'` event is the lower-level, documented-reliable signal
 * (Node's recommendation over `IncomingMessage#close`/`#aborted`) and does
 * not depend on Nest's SSE pipeline noticing anything — `ChatService` uses
 * it as an INDEPENDENT abort source alongside the Observable-teardown path
 * (so an environment where the latter DOES work, e.g. a future Nest
 * version, keeps working too; whichever fires first wins, harmless if both
 * do since `AbortController.abort()` is idempotent).
 */
@Controller('v1')
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @UseGuards(TenantAuthGuard)
  @Sse('chat', { method: RequestMethod.POST })
  @HttpCode(HttpStatus.OK)
  async chat(
    @CurrentTenant() tenant: AuthTenant,
    @Body() body: ChatDto,
    @Req() request: IncomingMessage,
    @Headers('idempotency-key') idempotencyKey?: string,
    @Headers('x-atlas-subject') subjectRef?: string,
  ): Promise<Observable<MessageEvent>> {
    return this.chatService.chat({
      tenant,
      body,
      idempotencyKey: idempotencyKey ?? null,
      subjectRef: subjectRef ?? null,
      socket: request.socket,
    });
  }
}
