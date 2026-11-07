'use client'

// The scrolling message area. Source of the markup (SMO-M36/A, Metronic 9.5.0):
// vendor/metronic/metronic-tailwind-react-concepts/app/ai/components/chat-messages.tsx
// (`flex flex-col h-full overflow-y-auto space-y-3.5`) placed as app/ai/chat/page.tsx
// places it (`flex-1 overflow-y-auto px-6 py-4`) — full thread width, no
// `max-w-3xl` (upstream keeps that only for the composer). What this adds is the streaming
// behaviour SMO-M10 asked for:
//  · auto-scroll ONLY while the reader is already at the bottom — scroll up
//    to read something and the stream stops yanking you back;
//  · a "jump to the newest" button appears while you are scrolled up;
//  · the streaming message is the same React element throughout (keyed by its
//    id), so text appends in place and nothing re-mounts per delta.
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Button, KeenIcon } from '@atlas/ui'
import { chatStrings } from '../strings'
import type { ChatMessageRow } from '../types'
import { MessageBubble } from './message-bubble'

const AT_BOTTOM_SLACK_PX = 56

export interface MessageThreadProps {
  messages: ChatMessageRow[]
  /** id of the message currently being streamed into, if any. */
  streamingMessageId: string | null
  loading: boolean
}

export function MessageThread({ messages, streamingMessageId, loading }: MessageThreadProps) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const atBottomRef = useRef(true)
  const [showJump, setShowJump] = useState(false)

  const scrollToBottom = useCallback((behavior: ScrollBehavior = 'auto') => {
    const node = scrollRef.current
    if (!node) return
    node.scrollTo({ top: node.scrollHeight, behavior })
    atBottomRef.current = true
    setShowJump(false)
  }, [])

  const onScroll = useCallback(() => {
    const node = scrollRef.current
    if (!node) return
    const distance = node.scrollHeight - node.scrollTop - node.clientHeight
    atBottomRef.current = distance <= AT_BOTTOM_SLACK_PX
    setShowJump(!atBottomRef.current)
  }, [])

  // Layout effect: follow the text in the same frame it is painted, so a fast
  // stream does not visibly jitter.
  const lastMessage = messages.length > 0 ? messages[messages.length - 1] : null
  useLayoutEffect(() => {
    if (atBottomRef.current) scrollToBottom()
  }, [messages.length, lastMessage?.content, scrollToBottom])

  // A freshly opened conversation always starts at the newest message.
  useEffect(() => {
    atBottomRef.current = true
    scrollToBottom()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [messages[0]?.conversationId])

  return (
    <div className="relative grow overflow-hidden">
      {/* `kt-scrollable-y-auto` is this app's Metronic v9 prefix — upstream's
          `scrollable-y-auto` does not exist in styles/metronic/scrollable.css.
          It only supplies the thin scrollbar; the overflow itself is the
          Tailwind utility, which would win over the CSS layer anyway. */}
      <div
        ref={scrollRef}
        onScroll={onScroll}
        className="kt-scrollable-y-auto h-full overflow-y-auto px-6 py-4"
      >
        <div className="flex flex-col space-y-3.5">
          {loading && <p className="py-8 text-center text-sm text-muted-foreground">{chatStrings.loadingMessages}</p>}

          {!loading && messages.length === 0 && (
            <div className="flex h-full flex-col items-center justify-center py-12 text-center">
              <KeenIcon icon="message-text-2" className="mb-3 text-2xl text-muted-foreground" />
              <p className="text-sm font-medium text-foreground">{chatStrings.emptyMessagesTitle}</p>
              <p className="mt-1 text-xs text-muted-foreground">{chatStrings.emptyMessagesBody}</p>
            </div>
          )}

          {messages.map((message) => (
            <MessageBubble
              key={message.id}
              message={message}
              isStreaming={message.id === streamingMessageId}
            />
          ))}
        </div>
      </div>

      {showJump && (
        <Button
          variant="mono"
          mode="icon"
          size="sm"
          onClick={() => scrollToBottom('smooth')}
          className="absolute bottom-3 end-3 rounded-full shadow-md"
          aria-label={chatStrings.emptyMessagesTitle}
        >
          <KeenIcon icon="arrow-down" />
        </Button>
      )}
    </div>
  )
}
