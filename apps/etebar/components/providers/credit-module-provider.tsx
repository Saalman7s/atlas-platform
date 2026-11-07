'use client'

import { createContext, ReactNode, useContext } from 'react'

// پیش‌فرض `true` = «قفل نیست»: اگر جایی بی provider رندر شد، منو ناگهان همه‌چیز را «به‌زودی» نکند.
const CreditModuleContext = createContext<boolean>(true)

export function CreditModuleProvider({ enabled, children }: { enabled: boolean; children: ReactNode }) {
  return <CreditModuleContext.Provider value={enabled}>{children}</CreditModuleContext.Provider>
}

export function useCreditModuleEnabled(): boolean {
  return useContext(CreditModuleContext)
}
