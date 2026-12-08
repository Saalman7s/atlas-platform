"use client"

import { useEffect } from "react"

/**
 * App-local theme bootstrap. The shared next-themes provider renders an inline
 * script from a client component, which React 19 rejects in this Next runtime.
 * Apply the persisted/system theme after mount without putting a script in the
 * React tree so the app can render normally.
 */
export function ThemeProvider({
  storageKey,
  children,
}: {
  storageKey: string
  children: React.ReactNode
}) {
  useEffect(() => {
    const root = document.documentElement
    let theme = "system"
    try {
      theme = window.localStorage.getItem(storageKey) || "system"
    } catch {
      // Storage can be unavailable in private browsing; system theme still works.
    }
    const resolved = theme === "system"
      ? (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light")
      : theme

    root.classList.remove("light", "dark")
    root.classList.add(resolved)
    root.style.colorScheme = resolved
  }, [storageKey])

  return children
}
