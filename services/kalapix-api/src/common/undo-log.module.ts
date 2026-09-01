import { Global, Module } from '@nestjs/common';
import { UndoLogService } from './undo-log.service';

@Global()
@Module({
  providers: [UndoLogService],
  exports: [UndoLogService],
})
export class UndoLogModule {}
