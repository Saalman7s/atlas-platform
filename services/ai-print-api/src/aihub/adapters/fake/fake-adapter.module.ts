import { Logger, Module, OnModuleInit } from '@nestjs/common';
import { AiHubAdapterRegistry } from '../contract';
import { FakeAdapter } from './fake.adapter';

const logger = new Logger('FakeAdapterModule');

/**
 * Decides whether the fake/echo adapter registers at all.
 *
 * Literal card rule: "selected by AI_HUB_FAKE_ADAPTER=1 … must be
 * impossible to enable in production — refuse to register when
 * NODE_ENV === 'production' unless the env var is explicitly set, and log
 * loudly when it is active."
 *
 * 🔴 Deliberately stricter than the literal rule, and the deviation is
 * written down here rather than hidden: reading "unless the env var is
 * explicitly set" as "unless AI_HUB_FAKE_ADAPTER=1 is set" would make the
 * production guard a no-op — AI_HUB_FAKE_ADAPTER=1 is already the ONLY
 * gate, so "refuse in production unless that same flag is set" can never
 * actually refuse anything a leaked `.env` couldn't already trigger. A
 * second, distinct break-glass variable closes that hole: in production,
 * BOTH `AI_HUB_FAKE_ADAPTER=1` AND `AI_HUB_FAKE_ADAPTER_ALLOW_IN_PRODUCTION=1`
 * must be explicitly set, so one copy-pasted dev `.env.production` cannot
 * silently turn every `/v1/generate` call into a deterministic echo.
 */
export function shouldRegisterFakeAdapter(): boolean {
  const requested = process.env['AI_HUB_FAKE_ADAPTER'] === '1';
  if (!requested) {
    return false;
  }

  const isProduction = process.env['NODE_ENV'] === 'production';
  if (!isProduction) {
    logger.warn(
      'AI_HUB_FAKE_ADAPTER=1 — the deterministic fake/echo ai-hub adapter is ACTIVE. ' +
        'No /v1/generate call reaches a real provider while this is set.',
    );
    return true;
  }

  const allowInProduction = process.env['AI_HUB_FAKE_ADAPTER_ALLOW_IN_PRODUCTION'] === '1';
  if (!allowInProduction) {
    logger.error(
      'AI_HUB_FAKE_ADAPTER=1 is set with NODE_ENV=production — REFUSING to register the fake adapter. ' +
        'Set AI_HUB_FAKE_ADAPTER_ALLOW_IN_PRODUCTION=1 as well if this is genuinely intended (it should ' +
        'never be for a real deployment).',
    );
    return false;
  }

  logger.error(
    '🔴 FAKE AI-HUB ADAPTER ACTIVE IN PRODUCTION — both AI_HUB_FAKE_ADAPTER=1 and ' +
      'AI_HUB_FAKE_ADAPTER_ALLOW_IN_PRODUCTION=1 are set. Every /v1/generate call returns a ' +
      'deterministic echo, not real model output.',
  );
  return true;
}

@Module({})
export class FakeAdapterModule implements OnModuleInit {
  constructor(private readonly registry: AiHubAdapterRegistry) {}

  onModuleInit(): void {
    if (!shouldRegisterFakeAdapter()) {
      return;
    }
    this.registry.register(new FakeAdapter());
  }
}
