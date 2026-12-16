'use client'

import { useParams } from 'next/navigation'
import { Button } from '@atlas/ui'
import { PageHeader } from '@/components/common/page-header'
import { SectionCard } from '@/components/common/section-card'
import { useState } from 'react'

export default function ComposePage() {
  const params = useParams<{ type: string }>()
  const [text, setText] = useState('')
  return (
    <div className="space-y-4 p-4 md:p-6" dir="rtl">
      <PageHeader title={`ثبت فعالیت: ${params.type}`} />
      <SectionCard contentClassName="p-4 space-y-3">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="متن فعالیت..."
            rows={6}
            className="w-full rounded-md border bg-background p-3 text-sm"
          />
          <Button className="w-full">ثبت</Button>
      </SectionCard>
    </div>
  )
}