import { AiRoute } from '@prisma/ai-print-client';

export interface ResolveRouteInput {
  tenantId: string;
  subjectRef?: string | null;
  /** If omitted, the subject's/workspace's default grant is used. */
  requestedRoute?: AiRoute;
}

export interface ResolvedRoute {
  route: AiRoute;
  grantId: string;
  isDefault: boolean;
  model: string | null;
}
