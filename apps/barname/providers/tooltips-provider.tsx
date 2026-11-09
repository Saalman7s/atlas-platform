// Source: apps/etebar/providers/tooltips-provider.tsx
"use client"

import { ReactNode } from "react"
import { TooltipProvider } from "@atlas/ui"

export function TooltipsProvider({ children }: { children: ReactNode }) {
  return <TooltipProvider delayDuration={0}>{children}</TooltipProvider>
}
