'use client';

import { createContext, useContext } from 'react';
import { useBillingData } from './use-billing-data';

type BillingDataContextValue = ReturnType<typeof useBillingData>;

const BillingDataContext = createContext<BillingDataContextValue | null>(null);

export function BillingDataProvider({ children }: { children: React.ReactNode }) {
  const value = useBillingData();
  return (
    <BillingDataContext.Provider value={value}>
      {children}
    </BillingDataContext.Provider>
  );
}

export function useBillingContext() {
  const context = useContext(BillingDataContext);
  if (!context) {
    throw new Error('useBillingContext must be used within BillingDataProvider');
  }
  return context;
}
