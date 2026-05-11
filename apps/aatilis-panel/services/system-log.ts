import { prisma } from '@/lib/prisma';
import { Prisma } from '@prisma/aatilis-client';

type TransactionClient = Prisma.TransactionClient;

interface SystemLogParams {
  userId?: string;
  // Aatilis fields
  action?: string;
  entity?: string;
  entityId?: string;
  details?: Record<string, unknown>;
  ipAddress?: string;
  // Metronic aliases (mapped to Aatilis fields)
  event?: string;       // → action
  entityType?: string;  // → entity
  description?: string; // → details.description
}

export async function systemLog(
  params: SystemLogParams,
  tx?: TransactionClient,
): Promise<void> {
  try {
    const client = tx || prisma;
    const action = params.action || params.event || 'UNKNOWN';
    const entity = params.entity || params.entityType;
    const details: Record<string, unknown> | undefined =
      params.details ||
      (params.description ? { description: params.description } : undefined);

    await client.activityLog.create({
      data: {
        userId: params.userId || null,
        action,
        entity: entity || null,
        entityId: params.entityId || null,
        details: details !== undefined ? (details as Prisma.InputJsonValue) : undefined,
        ipAddress: params.ipAddress || null,
      },
    });
  } catch (err) {
    console.error('[systemLog] Failed to log activity:', err);
  }
}
