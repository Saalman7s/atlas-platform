import { createParamDecorator, ExecutionContext } from '@nestjs/common';

export type AuthTenant = {
  id: string;
  slug: string;
  name: string;
  apiToken: string;
};

export const CurrentTenant = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthTenant | undefined => {
    const req = ctx.switchToHttp().getRequest<{ tenant?: AuthTenant }>();
    return req.tenant;
  },
);
