'use client'
import { useState } from 'react'
import { Card, CardContent } from '@atlas/ui'
import { Button } from '@atlas/ui'
import { Textarea } from '@atlas/ui'
export default function ComposePage() {
  const [body, setBody] = useState('')
  return (
    <div className="container mx-auto p-6 max-w-2xl">
      <h1 className="text-2xl font-bold mb-6">نوشتن پست</h1>
      <Card><CardContent className="p-4 space-y-3">
        <Textarea placeholder="چه می‌خوانید؟ یادداشت، نقل قول یا نقد…" value={body} onChange={(e) => setBody(e.target.value)} rows={6} />
        <Button>انتشار</Button>
      </CardContent></Card>
    </div>
  )
}
