'use client'

// VKL-M11/3c — یک شمارنده‌ی کوچک مشترک: صفحه‌ی دستیار وقتی گفت‌وگوی تازه‌ای
// ساخته شد (یا عنوانش از سمت سرور عوض شد) `bumpAssistantChats()` را صدا می‌زند و
// ستون دوم سایدبار (`assistant-chats.tsx`) فهرست را بازخوانی می‌کند.
//
// چرا store و نه prop: سایدبار در `dashboard-layout.tsx` رندر می‌شود و صفحه در
// `app/dashboard/assistant/` — هیچ والد مشترکی برای prop نیست. zustand از قبل
// وابستگی این اپ است (`hooks/use-sidebar.ts`)، پس چیز تازه‌ای اضافه نمی‌کند.
import { create } from 'zustand'

interface AssistantChatsState {
  /** هر بار تغییر کند یعنی «فهرست گفت‌وگوها را دوباره بگیر» */
  revision: number
  bump: () => void
}

export const useAssistantChatsStore = create<AssistantChatsState>()((set) => ({
  revision: 0,
  bump: () => set((s) => ({ revision: s.revision + 1 })),
}))

/** بی‌نیاز به هوک — از هر جایی (مثلاً یک callback) قابل صداکردن است. */
export function bumpAssistantChats(): void {
  useAssistantChatsStore.getState().bump()
}
