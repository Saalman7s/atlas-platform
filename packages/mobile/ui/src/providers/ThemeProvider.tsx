import React, { createContext, useContext, useMemo } from 'react'
import { tokens, type MobileTokens } from '../theme/tokens'

type ColorOverrides = Partial<MobileTokens['color']>

const ThemeContext = createContext<MobileTokens>(tokens)

export function ThemeProvider({
  children,
  colors,
}: {
  children: React.ReactNode
  colors?: ColorOverrides
}) {
  const value = useMemo<MobileTokens>(
    () => (colors ? { ...tokens, color: { ...tokens.color, ...colors } } : tokens),
    [colors],
  )
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export function useTheme(): MobileTokens {
  return useContext(ThemeContext)
}
