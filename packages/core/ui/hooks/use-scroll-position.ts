// Source: apps/etebar/hooks/use-scroll-position.ts
// Lifted to @atlas/ui (card 30, BRB-M3) from apps/barname/components/layouts/hooks/use-scroll-position.ts
'use client'

import { RefObject, useEffect, useState } from 'react'

interface UseScrollPositionProps {
  targetRef?: RefObject<HTMLElement | Document | undefined>
}

export function useScrollPosition({
  targetRef,
}: UseScrollPositionProps = {}): number {
  const [scrollPosition, setScrollPosition] = useState<number>(0)

  useEffect(() => {
    // If the ref is not provided or its current value is null, fall back to document
    const target = targetRef?.current || document
    const scrollable = target === document ? window : target

    const updatePosition = () => {
      // Determine if we're scrolling the document or a specific element
      const scrollY =
        target === document
          ? window.scrollY
          : (target as HTMLElement).scrollTop
      setScrollPosition(scrollY)
    }

    scrollable.addEventListener('scroll', updatePosition)

    // Set the initial position
    updatePosition()

    return () => {
      scrollable.removeEventListener('scroll', updatePosition)
    }
  }, [targetRef])

  return scrollPosition
}
