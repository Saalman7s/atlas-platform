import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { AuthController } from './auth.controller';
import { TenantAuthGuard } from './tenant-auth.guard';

@Module({
  imports: [PrismaModule],
  controllers: [AuthController],
  providers: [TenantAuthGuard],
  exports: [TenantAuthGuard],
})
export class AuthModule {}
