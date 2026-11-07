import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma/prisma.module';
import { RouteResolverService } from './route-resolver.service';

@Module({
  imports: [PrismaModule],
  providers: [RouteResolverService],
  exports: [RouteResolverService],
})
export class RoutingModule {}
