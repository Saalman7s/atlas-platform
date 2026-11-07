'use client'

// کارت SMO-M28: کانتکست عنوان سشن انتخاب‌شده در breadcrumb هدر.
// الگو: console-access-context.tsx همین پوشه.
//
// `ChatTitleProvider` در `Demo1Shell` ی `dashboard-layout.tsx` می‌نشیند
// تا هم `Header` و هم هر صفحه‌ی زیر `/dashboard` بتوانند به آن دسترسی داشته باشند.
// `chat-workspace.tsx` با `setChatSessionTitle` عنوان را می‌نویسد؛
// `header.tsx` با `useChatTitle` آن را می‌خواند و به breadcrumb می‌افزاید.
import { createContext, useContext, useState, type ReactNode } from 'react'

interface ChatTitleContextValue {
  chatSessionTitle: string | null
  setChatSessionTitle: (title: string | null) => void
}

const ChatTitleContext = createContext<ChatTitleContextValue>({
  chatSessionTitle: null,
  setChatSessionTitle: () => {},
})

export function ChatTitleProvider({ children }: { children: ReactNode }) {
  const [chatSessionTitle, setChatSessionTitle] = useState<string | null>(null)
  return (
    <ChatTitleContext.Provider value={{ chatSessionTitle, setChatSessionTitle }}>
      {children}
    </ChatTitleContext.Provider>
  )
}

export function useChatTitle(): ChatTitleContextValue {
  return useContext(ChatTitleContext)
}
