'use client'

import { useEffect } from 'react'
import { Container } from '@/components/common/container'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { KeenIcon } from '@/components/ui/keenicons'

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <Container>
      <Alert variant="destructive" className="flex items-start gap-3 p-5">
        <KeenIcon icon="information-2" className="text-xl mt-0.5" />
        <div className="flex flex-col gap-2">
          <p className="font-semibold">خطایی رخ داده است</p>
          <p className="text-sm opacity-80">{error.message || 'یک خطای غیرمنتظره رخ داده است'}</p>
          <Button variant="outline" size="sm" className="w-fit mt-1" onClick={reset}>
            تلاش مجدد
          </Button>
        </div>
      </Alert>
    </Container>
  )
}
