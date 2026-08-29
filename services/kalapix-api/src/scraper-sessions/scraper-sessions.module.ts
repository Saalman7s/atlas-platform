import { Module } from '@nestjs/common';
import { ScraperSessionsController } from './scraper-sessions.controller';
import { ScraperSessionsService } from './scraper-sessions.service';

@Module({
  controllers: [ScraperSessionsController],
  providers: [ScraperSessionsService],
})
export class ScraperSessionsModule {}
