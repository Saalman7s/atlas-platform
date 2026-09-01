import { Module } from '@nestjs/common';
import { ImagesModule } from '../images/images.module';
import { IssuesModule } from '../issues/issues.module';
import { CandidatesModule } from '../candidates/candidates.module';
import { UndoController } from './undo.controller';

@Module({
  imports: [ImagesModule, IssuesModule, CandidatesModule],
  controllers: [UndoController],
})
export class UndoModule {}
