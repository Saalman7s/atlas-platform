'use client';

// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/user-management/users/[id]/components/user-context.tsx

import { createContext, useContext, ReactNode } from 'react';

interface Personnel {
  id: string;
  firstName: string;
  lastName: string;
  personnelCode: string | null;
  nationalCode: string | null;
  mobile: string;
  email: string | null;
  position: string | null;
  status: string;
  monthlyLimit: string;
  currentDebt: string;
  creditStatus: string | null;
  [key: string]: any;
}

interface PersonnelContextType {
  personnel: Personnel;
}

const PersonnelContext = createContext<PersonnelContextType | undefined>(undefined);

export function PersonnelProvider({
  personnel,
  children,
}: {
  personnel: Personnel;
  children: ReactNode;
}) {
  return (
    <PersonnelContext.Provider value={{ personnel }}>
      {children}
    </PersonnelContext.Provider>
  );
}

export function usePersonnelContext() {
  const context = useContext(PersonnelContext);
  if (!context) {
    throw new Error('usePersonnelContext must be used within PersonnelProvider');
  }
  return context;
}
