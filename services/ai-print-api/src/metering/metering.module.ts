import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { PricingModule } from '../pricing/pricing.module';
import { MeteringService } from './metering.service';
import { TokenPricingService } from './token-pricing.service';

@Module({
  imports: [PrismaModule, PricingModule],
  providers: [MeteringService, TokenPricingService],
  exports: [MeteringService, TokenPricingService],
})
export class MeteringModule {}
