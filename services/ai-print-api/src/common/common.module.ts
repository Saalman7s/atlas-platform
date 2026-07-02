import { Module } from '@nestjs/common';
import { ProviderKeyEncryptionService } from './provider-key-encryption.service';

@Module({
  providers: [ProviderKeyEncryptionService],
  exports: [ProviderKeyEncryptionService],
})
export class CommonModule {}
