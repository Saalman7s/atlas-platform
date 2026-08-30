import { Module } from '@nestjs/common';
import { StructuredLoggerService } from '@atlas/nestjs';
import { HealthModule } from './health/health.module';
import { PrismaModule } from './prisma/prisma.module';
import { QueuesModule } from './queues/queues.module';
import { S3Module } from './s3/s3.module';
import { StatsModule } from './stats/stats.module';
import { ProductsModule } from './products/products.module';
import { ImagesModule } from './images/images.module';
import { CandidatesModule } from './candidates/candidates.module';
import { SnappMatchesModule } from './snapp-matches/snapp-matches.module';
import { SitesModule } from './sites/sites.module';
import { ScraperSessionsModule } from './scraper-sessions/scraper-sessions.module';
import { IssuesModule } from './issues/issues.module';
import { JobsModule } from './jobs/jobs.module';
import { TaxonomyModule } from './taxonomy/taxonomy.module';

@Module({
  imports: [
    PrismaModule,
    S3Module,
    HealthModule,
    QueuesModule,
    StatsModule,
    ProductsModule,
    ImagesModule,
    CandidatesModule,
    SnappMatchesModule,
    SitesModule,
    ScraperSessionsModule,
    IssuesModule,
    JobsModule,
    TaxonomyModule,
  ],
  providers: [StructuredLoggerService],
})
export class AppModule {}
