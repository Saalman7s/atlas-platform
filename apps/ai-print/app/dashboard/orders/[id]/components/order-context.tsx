'use client';

// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/user-management/users/[id]/components/user-context.tsx

import { createContext, useContext, ReactNode } from 'react';
import type { AippOrderDetail } from '@/lib/aipp-types';

interface OrderContextType {
  order: AippOrderDetail;
}

const OrderContext = createContext<OrderContextType | undefined>(undefined);

export function OrderProvider({
  order,
  children,
}: {
  order: AippOrderDetail;
  children: ReactNode;
}) {
  return <OrderContext.Provider value={{ order }}>{children}</OrderContext.Provider>;
}

export function useOrderContext() {
  const context = useContext(OrderContext);
  if (!context) {
    throw new Error('useOrderContext must be used within OrderProvider');
  }
  return context;
}
