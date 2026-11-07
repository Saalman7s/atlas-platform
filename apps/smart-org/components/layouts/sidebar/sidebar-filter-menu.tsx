'use client'

// SMO-M36/D1 — دکمه‌ی فیلتر کنار «+» ی «مدیرهای هوشمند»، به شکل منوی فهرست
// سشن‌های Claude (Filter: Active/Archived، Sort by).
// Source: components/session-rail/rail-filter-menu.tsx (خودش از
// vendor/metronic/.../partials/topbar/chat-sheet.tsx: `DropdownMenuTrigger
// asChild` + `Button variant="ghost" mode="icon"`). تفاوت عمدی: زیرمنو نیست —
// دو گروه رادیویی تخت با `DropdownMenuLabel`، چون هر کدام ۲–۳ گزینه دارد.
import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  KeenIcon,
} from '@atlas/ui'
import { cn } from '@/lib/utils'
import { updateSidebarPrefs, type SidebarSort, type SidebarView, type SidebarPrefs } from './sidebar-prefs-store'

const VIEW_LABEL: Record<SidebarView, string> = {
  active: 'فعال',
  archived: 'آرشیو',
}
const VIEW_HINT: Record<SidebarView, string> = {
  active: 'در حال کار، منتظر پاسخ، بیکار',
  archived: 'stop شده، تحویل به جانشین، یا بی‌فعالیت بیش از ۵ روز',
}
const SORT_LABEL: Record<SidebarSort, string> = {
  activity: 'آخرین فعالیت',
  created: 'تاریخ ساخت',
  name: 'نام',
}
const VIEW_ORDER: SidebarView[] = ['active', 'archived']
const SORT_ORDER: SidebarSort[] = ['activity', 'created', 'name']

export function SidebarFilterMenu({ prefs }: { prefs: SidebarPrefs }) {
  const label = 'فیلتر و مرتب‌سازی'
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          mode="icon"
          size="sm"
          aria-label={label}
          title={label}
          className={cn(
            'size-5 text-muted-foreground/70 hover:text-foreground',
            // آرشیو انتخاب شده ⇒ دکمه رنگ می‌گیرد تا فهرست «کم» گمراه نکند.
            prefs.view === 'archived' && 'text-primary',
          )}
        >
          <KeenIcon icon="filter" className="text-sm" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-56" side="bottom" align="end">
        <DropdownMenuLabel>فیلتر</DropdownMenuLabel>
        <DropdownMenuRadioGroup
          value={prefs.view}
          onValueChange={(value) => updateSidebarPrefs({ view: value as SidebarView })}
        >
          {VIEW_ORDER.map((option) => (
            <DropdownMenuRadioItem key={option} value={option}>
              <span className="flex flex-col">
                <span>{VIEW_LABEL[option]}</span>
                <span className="text-xs text-muted-foreground">{VIEW_HINT[option]}</span>
              </span>
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
        <DropdownMenuSeparator />
        <DropdownMenuLabel>مرتب‌سازی</DropdownMenuLabel>
        <DropdownMenuRadioGroup
          value={prefs.sort}
          onValueChange={(value) => updateSidebarPrefs({ sort: value as SidebarSort })}
        >
          {SORT_ORDER.map((option) => (
            <DropdownMenuRadioItem key={option} value={option}>
              {SORT_LABEL[option]}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
