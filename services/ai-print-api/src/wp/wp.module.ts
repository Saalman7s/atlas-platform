import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { CommonModule } from '../common/common.module';
import { JobsModule } from '../jobs/jobs.module';
import { OrdersModule } from '../orders/orders.module';
import { PricingModule } from '../pricing/pricing.module';
import { PrismaModule } from '../prisma/prisma.module';
import { StorageModule } from '../storage/storage.module';
import { WpOrdersController } from './wp-orders.controller';
import { WpOrdersService } from './wp-orders.service';
import { WpSettingsController } from './wp-settings.controller';
import { WpSettingsService } from './wp-settings.service';

@Module({
  imports: [
    AuthModule,
    OrdersModule,
    JobsModule,
    PrismaModule,
    StorageModule,
    PricingModule,
    CommonModule,
  ],
  controllers: [WpOrdersController, WpSettingsController],
  providers: [WpOrdersService, WpSettingsService],
})
export class WpModule {}
