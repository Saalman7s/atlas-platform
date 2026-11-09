// Source: vendor/metronic/metronic-tailwind-react-demos/hooks/use-body-class.ts
// (مسیر مصرف: apps/etebar/hooks/use-body-class.ts)
'use client'

import { useEffect } from 'react'

export function useBodyClass(className: string) {
  useEffect(() => {
    const classList = className.split(/\s+/).filter(Boolean)

    classList.forEach((cls) => {
      document.body.classList.add(cls)
    })

    return () => {
      classList.forEach((cls) => {
        document.body.classList.remove(cls)
      })
    }
  }, [className])
}
