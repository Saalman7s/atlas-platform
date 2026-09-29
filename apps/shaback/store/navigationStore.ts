import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'

interface NavigationState {
  stack: string[]
  push: (path: string) => void
  pop: () => string | undefined
  replace: (path: string) => void
  reset: (path?: string) => void
}

/**
 * ردیابی عمق ناوبری SPA — چون window.history.length همیشه بعد از اولین
 * navigation در Next.js بزرگ‌تر از ۱ است و برای تشخیص «صفحه ریشه» قابل اتکا نیست.
 *
 * در sessionStorage پایدار می‌ماند: در WebView ایتا (اندروید)، باز کردن
 * انتخاب‌گر فایل بومی (آپلود تصویر) می‌تواند باعث reclaim حافظه و reload
 * صفحه توسط سیستم‌عامل شود — بدون این persist، stack خالی می‌شد و دکمه
 * بازگشت ایتا مخفی می‌ماند (فقط دکمه بستن برنامک نشان داده می‌شود).
 */
export const useNavigationStore = create<NavigationState>()(
  persist(
    (set, get) => ({
      stack: [],
      push: (path: string) => {
        const s = get().stack
        // avoid consecutive duplicates
        if (s[s.length - 1] === path) return
        set({ stack: [...s, path] })
      },
      pop: () => {
        const s = get().stack
        if (s.length === 0) return undefined
        const last = s[s.length - 1]
        set({ stack: s.slice(0, s.length - 1) })
        return last
      },
      replace: (path: string) => {
        const s = get().stack
        if (s.length === 0) {
          set({ stack: [path] })
        } else {
          set({ stack: [...s.slice(0, s.length - 1), path] })
        }
      },
      reset: (path?: string) => {
        set({ stack: path ? [path] : [] })
      },
    }),
    {
      name: 'eitaa-navigation-stack',
      storage: createJSONStorage(() => sessionStorage),
      partialize: (state) => ({ stack: state.stack }),
    },
  ),
)
