import { Global, Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma/prisma.module';
import { StationsController } from './stations.controller';
import { StationPoolService } from './station-pool.service';

/**
 * `src/aihub/stations/**` (card ۳۵). `@Global()` so `StationPoolService`
 * is constructor-injectable from `ChatService`/`GenerateService` (card
 * ۳۵'s OTHER owned files, in `ChatModule`/`GenerateModule`) WITHOUT this
 * card editing either of those two modules — exactly the same pattern
 * `AiHubAdapterRegistryModule` already uses in this codebase (see
 * `adapters/contract.ts`'s doc comment): a `@Global()` module's exports
 * become available anywhere in the graph once the module is imported ONCE,
 * which `aihub.module.ts` does (one import line, the same "a new
 * module adds exactly one line" convention every adapter card before this
 * one already followed for its own module).
 */
@Global()
@Module({
  imports: [PrismaModule],
  controllers: [StationsController],
  providers: [StationPoolService],
  exports: [StationPoolService],
})
export class StationsModule {}
