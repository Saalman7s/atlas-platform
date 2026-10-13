import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma/prisma.module';
import { MeteringModule } from '../../metering/metering.module';
import { RoutingModule } from '../routing/routing.module';
import { AiHubAdapterRegistryModule } from '../adapters/contract';
import { ChatController } from './chat.controller';
import { ChatService } from './chat.service';
import { OwnerRouteLockService } from '../generate/owner-route-lock.service';

/**
 * `src/aihub/chat/**` (card ۵). Deliberately does NOT import
 * `FakeAdapterModule` — that is `GenerateModule`'s (card ۴'s) job, and
 * `AiHubAdapterRegistry` is a single `@Global()` singleton (see
 * `adapters/contract.ts`), so whichever module registers the fake adapter
 * first is enough; both cards importing `AiHubAdapterRegistryModule` here
 * is just making each module self-sufficient against DI-graph import
 * order, not a second registration (the registry module's providers are
 * ordinary singletons, re-imported safely).
 *
 * `OwnerRouteLockService` is provided again here, as its OWN instance,
 * rather than importing it from `GenerateModule` (which does not export
 * it, and this card does not edit that file to add an export). This is
 * safe by the service's own design: the real mutual exclusion is a
 * Postgres `pg_try_advisory_xact_lock`, not any in-process state on the
 * class instance — two separate instances of this service, in two
 * separate modules (or even two separate processes), still serialize
 * correctly against each other because they all talk to the same
 * database-level advisory lock.
 */
@Module({
  imports: [PrismaModule, MeteringModule, RoutingModule, AiHubAdapterRegistryModule],
  controllers: [ChatController],
  providers: [ChatService, OwnerRouteLockService],
  exports: [ChatService],
})
export class ChatModule {}
