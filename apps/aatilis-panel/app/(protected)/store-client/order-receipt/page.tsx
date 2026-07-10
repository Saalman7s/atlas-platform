'use client';

import { Container } from '@atlas/ui';
import { OrderReceiptContent } from '@/app/(protected)/store-client/order-receipt/content';

export default function OrderReceiptPage() {
  return (
    <Container>
      <OrderReceiptContent />
    </Container>
  );
}
