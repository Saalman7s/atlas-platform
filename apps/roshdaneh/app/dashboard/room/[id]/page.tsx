'use client'

import { useParams } from 'next/navigation'
import { Card, CardContent, Input, Button } from '@atlas/ui'
import { Send } from 'lucide-react'
import { useState } from 'react'

export default function RoomChatPage() {
  const params = useParams<{ id: string }>()
  const [text, setText] = useState('')

  return (
    <div className="flex h-[calc(100vh-8rem)] flex-col p-4" dir="rtl">
      <h1 className="text-lg font-bold mb-3">اتاق گفت‌وگو {params.id}</h1>
      <div className="flex-1 overflow-y-auto space-y-2">
        <Card>
          <CardContent className="p-3">
            <p className="text-sm">پیامی وجود ندارد.</p>
          </CardContent>
        </Card>
      </div>
      <div className="flex gap-2 mt-3">
        <Input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="پیام..."
          className="flex-1"
        />
        <Button size="icon">
          <Send className="h-4 w-4" />
        </Button>
      </div>
    </div>
  )
}