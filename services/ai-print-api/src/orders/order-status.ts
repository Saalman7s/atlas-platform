import { OrderStatus } from '@prisma/ai-print-client';

/**
 * Valid order status transitions for the AI print lifecycle.
 *
 * Happy path:
 *   PENDING → PROCESSING → PREVIEW_READY → PAID → PRINT_READY → COMPLETED
 *
 * Side exits:
 *   FAILED    — worker exhausted retries or release failed (retryable → PROCESSING)
 *   CANCELLED — order cancelled before completion (terminal)
 *
 * - PROCESSING / PREVIEW_READY are set by the job worker.
 * - PAID is set on payment (WooCommerce payment_complete → markPaid).
 * - PRINT_READY is set by releaseHq, which is only allowed from PAID.
 * - COMPLETED is set when the admin downloads/prints the HQ file or the WC
 *   order is completed.
 */
export const ORDER_STATUS_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  [OrderStatus.PENDING]: [
    OrderStatus.PROCESSING,
    OrderStatus.CANCELLED,
    OrderStatus.FAILED,
  ],
  [OrderStatus.PROCESSING]: [
    OrderStatus.PREVIEW_READY,
    OrderStatus.FAILED,
    OrderStatus.CANCELLED,
  ],
  [OrderStatus.PREVIEW_READY]: [OrderStatus.PAID, OrderStatus.CANCELLED],
  [OrderStatus.PAID]: [OrderStatus.PRINT_READY, OrderStatus.FAILED],
  [OrderStatus.PRINT_READY]: [OrderStatus.COMPLETED, OrderStatus.FAILED],
  [OrderStatus.COMPLETED]: [],
  [OrderStatus.FAILED]: [OrderStatus.PROCESSING, OrderStatus.CANCELLED],
  [OrderStatus.CANCELLED]: [],
};

/** Whether a transition from `from` to `to` is allowed by the state machine. */
export function canTransition(from: OrderStatus, to: OrderStatus): boolean {
  return ORDER_STATUS_TRANSITIONS[from]?.includes(to) ?? false;
}
