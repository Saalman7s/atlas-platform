import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { AiHubModule } from './aihub/aihub.module';
import { AiModule } from './ai/ai.module';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './auth/auth.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { HealthModule } from './health/health.module';
import { JobsModule } from './jobs/jobs.module';
import { OrdersModule } from './orders/orders.module';
import { PricingModule } from './pricing/pricing.module';
import { PrismaModule } from './prisma/prisma.module';
import { StorageModule } from './storage/storage.module';
import { TenantsModule } from './tenants/tenants.module';
import { WpModule } from './wp/wp.module';
import { StructuredLoggerService } from '@atlas/nestjs';

@Module({
  imports: [
    ScheduleModule.forRoot(),
    PrismaModule,
    OrdersModule,
    JobsModule,
    StorageModule,
    AiModule,
    AiHubModule,
    AuthModule,
    PricingModule,
    DashboardModule,
    WpModule,
    TenantsModule,
    HealthModule,
  ],
  controllers: [AppController],
  providers: [AppService, StructuredLoggerService],
})
export class AppModule {}
