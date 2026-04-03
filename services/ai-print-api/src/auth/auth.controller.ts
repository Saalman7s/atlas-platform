import { Controller, Get, UseGuards } from '@nestjs/common';
import { CurrentTenant } from './current-tenant.decorator';
import { TenantAuthGuard } from './tenant-auth.guard';

@Controller('api/v1/auth')
@UseGuards(TenantAuthGuard)
export class AuthController {
  @Get('test')
  testConnection(@CurrentTenant() tenant: { id: string; slug: string; name: string }) {
    return {
      success: true,
      tenant,
    };
  }
}
