import { Module } from '@nestjs/common';
import { StructuredLoggerService } from '@atlas/nestjs';
import { HealthModule } from './health/health.module';
import { PrismaModule } from './prisma/prisma.module';
import { QueuesModule } from './queues/queues.module';
import { S3Module } from './s3/s3.module';
import { UndoLogModule } from './common/undo-log.module';
import { StatsModule } from './stats/stats.module';
import { ProductsModule } from './products/products.module';
import { ImagesModule } from './images/images.module';
import { CandidatesModule } from './candidates/candidates.module';
import { SnappMatchesModule } from './snapp-matches/snapp-matches.module';
import { SitesModule } from './sites/sites.module';
import { ScraperSessionsModule } from './scraper-sessions/scraper-sessions.module';
import { DiscoveryStatusModule } from './discovery-status/discovery-status.module';
import { IssuesModule } from './issues/issues.module';
import { JobsModule } from './jobs/jobs.module';
import { TaxonomyModule } from './taxonomy/taxonomy.module';
import { UndoModule } from './undo/undo.module';

@Module({
  imports: [
    PrismaModule,
    S3Module,
    UndoLogModule,
    HealthModule,
    QueuesModule,
    StatsModule,
    ProductsModule,
    ImagesModule,
    CandidatesModule,
    SnappMatchesModule,
    SitesModule,
    ScraperSessionsModule,
    DiscoveryStatusModule,
    IssuesModule,
    JobsModule,
    TaxonomyModule,
    UndoModule,
  ],
  providers: [StructuredLoggerService],
})
export class AppModule {}
