import { Global, Module } from '@nestjs/common';
import { KalapixS3Service } from './s3.service';

@Global()
@Module({
  providers: [KalapixS3Service],
  exports: [KalapixS3Service],
})
export class S3Module {}
