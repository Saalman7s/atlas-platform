/**
 * Runnable proof for card ۲۶b's `route` field on `GenerateDto`/`ChatDto` —
 * no test framework, per the pattern `owner-route-lock.check.ts` (card ۴)
 * already established in this service. This is pure `class-validator`
 * behaviour (no DB, no network), so it is run with plain `ts-node`:
 *
 *   node -r ts-node/register -r tsconfig-paths/register \
 *     src/aihub/generate/__checks__/explicit-route-dto.check.ts
 *
 * Proves the one thing the whitelist trap makes easy to get wrong silently:
 * `route` must survive `ValidationPipe({ whitelist: true })` when it is a
 * real `AiRoute` value, must be REJECTED (not silently stripped or
 * coerced) when it is garbage, and must be entirely optional — exactly the
 * same three cases on both DTOs, since `ChatDto` is deliberately the same
 * validated shape as `GenerateDto` (card ۵'s own rule).
 */
import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { AiRoute } from '@prisma/ai-print-client';
import { GenerateDto } from '../dto/generate.dto';
import { ChatDto } from '../../chat/dto/chat.dto';

let passCount = 0;
let failCount = 0;
function report(label: string, ok: boolean, detail?: string): void {
  if (ok) {
    passCount++;
    console.log(`PASS — ${label}`);
  } else {
    failCount++;
    console.log(`FAIL — ${label}${detail ? `: ${detail}` : ''}`);
  }
}

const baseInput = { messages: [{ role: 'user', content: 'hi' }] };

async function checkDto(name: string, Dto: new () => GenerateDto | ChatDto): Promise<void> {
  // (1) absent — valid, today's behaviour unchanged.
  {
    const instance = plainToInstance(Dto, { feature: 'f', input: baseInput });
    const errors = await validate(instance);
    report(`${name}: route absent ⇒ valid`, errors.length === 0, JSON.stringify(errors));
    report(`${name}: route absent ⇒ property is undefined (not stripped-then-defaulted to something truthy)`, instance.route === undefined);
  }

  // (2) a real AiRoute value — valid, and NOT stripped by whitelist.
  {
    const instance = plainToInstance(Dto, { feature: 'f', input: baseInput, route: AiRoute.OLLAMA });
    const errors = await validate(instance);
    report(`${name}: route="OLLAMA" ⇒ valid`, errors.length === 0, JSON.stringify(errors));
    report(`${name}: route="OLLAMA" ⇒ survives whitelist as the real value`, instance.route === AiRoute.OLLAMA, `got ${instance.route}`);
  }

  // (3) garbage — rejected, never silently coerced or ignored.
  {
    const instance = plainToInstance(Dto, { feature: 'f', input: baseInput, route: 'NOT_A_REAL_ROUTE' });
    const errors = await validate(instance);
    const routeError = errors.find((e) => e.property === 'route');
    report(`${name}: route="NOT_A_REAL_ROUTE" ⇒ rejected`, Boolean(routeError), JSON.stringify(errors));
  }
}

async function main(): Promise<void> {
  await checkDto('GenerateDto', GenerateDto);
  await checkDto('ChatDto', ChatDto);

  console.log(`\n${passCount} passed, ${failCount} failed`);
  if (failCount > 0) {
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error('explicit-route-dto.check.ts crashed:', error);
  process.exitCode = 1;
});
