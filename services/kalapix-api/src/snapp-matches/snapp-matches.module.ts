import { Module } from '@nestjs/common';
import { SnappMatchesController } from './snapp-matches.controller';
import { SnappMatchesService } from './snapp-matches.service';

@Module({
  controllers: [SnappMatchesController],
  providers: [SnappMatchesService],
})
export class SnappMatchesModule {}
