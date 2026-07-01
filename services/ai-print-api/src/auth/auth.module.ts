import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { AdminAuthGuard } from './admin-auth.guard';
import { AuthController } from './auth.controller';
import { TenantAuthGuard } from './tenant-auth.guard';

@Module({
  imports: [PrismaModule],
  controllers: [AuthController],
  providers: [TenantAuthGuard, AdminAuthGuard],
  exports: [TenantAuthGuard, AdminAuthGuard],
})
export class AuthModule {}
