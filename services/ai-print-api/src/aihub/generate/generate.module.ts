import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma/prisma.module';
import { MeteringModule } from '../../metering/metering.module';
import { RoutingModule } from '../routing/routing.module';
import { AiHubAdapterRegistryModule } from '../adapters/contract';
import { FakeAdapterModule } from '../adapters/fake/fake-adapter.module';
import { GenerateController } from './generate.controller';
import { GenerateService } from './generate.service';
import { OwnerRouteLockService } from './owner-route-lock.service';

/**
 * `src/aihub/generate/**` (card ۴). Imports `AiHubAdapterRegistryModule`
 * (the `@Global()` registry — see `adapters/contract.ts`) and
 * `FakeAdapterModule` here, rather than importing both separately in
 * `aihub.module.ts`, so this card's single shared edit to that file stays
 * exactly one import line: `GenerateModule`.
 */
@Module({
  imports: [PrismaModule, MeteringModule, RoutingModule, AiHubAdapterRegistryModule, FakeAdapterModule],
  controllers: [GenerateController],
  providers: [GenerateService, OwnerRouteLockService],
  exports: [GenerateService],
})
export class GenerateModule {}
