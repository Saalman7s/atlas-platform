// Source: vendor/metronic/metronic-tailwind-react-demos/hooks/use-viewport.ts
// Note: SSR-safe — از useMounted برای جلوگیری از hydration mismatch استفاده کنید
import { useEffect, useState } from 'react'

type UseViewport = [number, number]

export function useViewport(): UseViewport {
  const [dimensions, setDimensions] = useState<UseViewport>([0, 0])

  useEffect(() => {
    const update = () => {
      setDimensions([window.innerHeight, window.innerWidth])
    }
    update()
    window.addEventListener('resize', update)
    return () => window.removeEventListener('resize', update)
  }, [])

  return dimensions
}
