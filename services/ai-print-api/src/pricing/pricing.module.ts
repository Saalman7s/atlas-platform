import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { CommonModule } from '../common/common.module';
import { PrismaModule } from '../prisma/prisma.module';
import { ExchangeRateService } from './exchange-rate.service';
import { PricingController } from './pricing.controller';
import { PricingService } from './pricing.service';

@Module({
  imports: [PrismaModule, AuthModule, CommonModule],
  controllers: [PricingController],
  providers: [PricingService, ExchangeRateService],
  exports: [PricingService, ExchangeRateService],
})
export class PricingModule {}
