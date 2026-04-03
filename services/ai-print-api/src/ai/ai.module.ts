import { Module } from '@nestjs/common';
import { AiController } from './ai.controller';
import { AiFallbackService } from './ai-fallback.service';

@Module({
  controllers: [AiController],
  providers: [AiFallbackService],
  exports: [AiFallbackService],
})
export class AiModule {}
