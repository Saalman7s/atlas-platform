'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Card, CardContent, Button } from '@atlas/ui'
import { Send, ChevronLeft, Image, Smile, X } from 'lucide-react'

export default function ComposePage() {
  const [text, setText] = useState('')
  const [tags, setTags] = useState<string[]>([])
  const [tagInput, setTagInput] = useState('')

  const addTag = () => {
    if (tagInput.trim() && !tags.includes(tagInput.trim())) {
      setTags((t) => [...t, tagInput.trim()])
      setTagInput('')
    }
  }

  const removeTag = (tag: string) => {
    setTags((t) => t.filter((x) => x !== tag))
  }

  return (
    <div className="space-y-4 p-4 md:p-6" dir="rtl">
      <div className="flex items-center gap-3">
        <Link href="/dashboard/feed" className="text-muted-foreground">
          <ChevronLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-xl font-black">نوشتن پست</h1>
      </div>

      <Card>
        <CardContent className="p-4 space-y-3">
          <textarea
            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm min-h-[120px] resize-none"
            placeholder="چه چیزی در ذهن داری؟"
            value={text}
            onChange={(e) => setText(e.target.value)}
          />

          {tags.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {tags.map((tag) => (
                <span
                  key={tag}
                  className="flex items-center gap-1 px-2 py-1 rounded-full bg-primary/10 text-primary text-xs"
                >
                  #{tag}
                  <button onClick={() => removeTag(tag)}>
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          )}

          <div className="flex items-center gap-2">
            <input
              className="flex-1 rounded-lg border border-border bg-background px-3 py-1.5 text-sm"
              placeholder="افزودن برچسب..."
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && addTag()}
            />
            <Button size="sm" variant="outline" onClick={addTag}>
              افزودن
            </Button>
          </div>

          <div className="flex items-center gap-2 pt-2 border-t border-border/50">
            <button className="p-2 rounded-lg hover:bg-muted text-muted-foreground">
              <Image className="h-5 w-5" />
            </button>
            <button className="p-2 rounded-lg hover:bg-muted text-muted-foreground">
              <Smile className="h-5 w-5" />
            </button>
            <Button className="mr-auto" disabled={!text.trim()}>
              <Send className="h-4 w-4 ml-1" /> ارسال
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
