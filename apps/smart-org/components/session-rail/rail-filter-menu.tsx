'use client'

// Source: vendor/metronic/metronic-tailwind-react-demos/app/components/partials/topbar/user-dropdown-menu.tsx
// (خطوط ۱۷۸–۲۲۱ — «Language ▸» : `DropdownMenuSub` + `DropdownMenuSubTrigger`
// با `Badge` ی مقدارِ فعلی روی `absolute end-0` + `DropdownMenuSubContent` +
// `DropdownMenuRadioGroup`/`DropdownMenuRadioItem`) و
// Source: vendor/metronic/metronic-tailwind-react-demos/app/components/partials/topbar/chat-sheet.tsx
// (خطوط ۱۴۹–۱۹۰ — `DropdownMenuTrigger asChild` با `Button variant="ghost"
// mode="icon"` و `DropdownMenuSub` داخلِ `DropdownMenuPortal`).
//
// تفاوت‌های عمدی با بالادست: upstream یک منوی زبان است (یک زیرمنو، آیتم‌ها
// پرچم دارند)؛ این‌جا سه زیرمنو داریم — دو تای رادیویی و یکی چک‌باکسی — و
// جای پرچم، برچسبِ مقدارِ فعلی روی `Badge` است. «New section» و «View all»
// ی اسکرین‌شات ساخته نشده‌اند و در منو نیستند (خواسته‌ی صریحِ کارت ۴۵).
import {
  Badge,
  Button,
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuPortal,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
  KeenIcon,
} from '@atlas/ui'
import type { RailFilter, RailGroupBy, RailSortBy } from '@/lib/rail/types'
import {
  RAIL_GROUP_BY_LABEL,
  RAIL_GROUP_BY_ORDER,
  RAIL_SORT_BY_LABEL,
  RAIL_SORT_BY_ORDER,
  railStrings,
} from './strings'

export interface RailFilterMenuProps {
  filter: RailFilter
  onChange: (patch: Partial<RailFilter>) => void
  /**
   * 🔴 هدف ۴ سعید: وقتی بخشِ «سشن‌های کنسول» رندر نمی‌شود، چک‌باکس‌هایش هم
   * در منو نیستند — وگرنه همان متنی که نباید در DOM باشد، از راهِ منو وارد
   * می‌شد (و گزینه‌ای بی‌اثر هم کاربر را گمراه می‌کرد).
   */
  sessionsVisible: boolean
}

/** عنوانِ `Badge` ی روی زیرمنوی «نمایش» — چند چیز روشن است. */
function showSummary(filter: RailFilter, sessionsVisible: boolean): string {
  const on: string[] = []
  if (filter.showConversations) on.push(railStrings.showConversations)
  if (sessionsVisible && filter.showSessions) on.push(railStrings.showSessions)
  if (sessionsVisible && filter.showFinished) on.push(railStrings.showFinished)
  return on.length > 0 ? on.join(' · ') : '—'
}

export function RailFilterMenu({ filter, onChange, sessionsVisible }: RailFilterMenuProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" mode="icon" size="sm" aria-label={railStrings.filterButton} title={railStrings.filterButton}>
          <KeenIcon icon="filter" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-60" side="bottom" align="end">
        {/* ── گروه‌بندی بر اساس ── */}
        <DropdownMenuSub>
          <DropdownMenuSubTrigger className="hover:[&_[data-slot=badge]]:border-input data-[state=open]:[&_[data-slot=badge]]:border-input">
            <KeenIcon icon="category" />
            <span className="relative flex grow items-center justify-between gap-2">
              {railStrings.groupByLabel}
              <Badge variant="outline" className="absolute end-0 top-1/2 -translate-y-1/2">
                {RAIL_GROUP_BY_LABEL[filter.groupBy]}
              </Badge>
            </span>
          </DropdownMenuSubTrigger>
          <DropdownMenuPortal>
            <DropdownMenuSubContent className="w-44">
              <DropdownMenuRadioGroup
                value={filter.groupBy}
                onValueChange={(value) => onChange({ groupBy: value as RailGroupBy })}
              >
                {RAIL_GROUP_BY_ORDER.filter((o) => sessionsVisible || o !== 'kind').map((option) => (
                  <DropdownMenuRadioItem key={option} value={option}>
                    {RAIL_GROUP_BY_LABEL[option]}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuSubContent>
          </DropdownMenuPortal>
        </DropdownMenuSub>

        {/* ── مرتب‌سازی بر اساس ── */}
        <DropdownMenuSub>
          <DropdownMenuSubTrigger className="hover:[&_[data-slot=badge]]:border-input data-[state=open]:[&_[data-slot=badge]]:border-input">
            <KeenIcon icon="sort" />
            <span className="relative flex grow items-center justify-between gap-2">
              {railStrings.sortByLabel}
              <Badge variant="outline" className="absolute end-0 top-1/2 -translate-y-1/2">
                {RAIL_SORT_BY_LABEL[filter.sortBy]}
              </Badge>
            </span>
          </DropdownMenuSubTrigger>
          <DropdownMenuPortal>
            <DropdownMenuSubContent className="w-48">
              <DropdownMenuRadioGroup
                value={filter.sortBy}
                onValueChange={(value) => onChange({ sortBy: value as RailSortBy })}
              >
                {RAIL_SORT_BY_ORDER.map((option) => (
                  <DropdownMenuRadioItem key={option} value={option}>
                    {RAIL_SORT_BY_LABEL[option]}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuSubContent>
          </DropdownMenuPortal>
        </DropdownMenuSub>

        <DropdownMenuSeparator />

        {/* ── نمایش ── */}
        <DropdownMenuSub>
          <DropdownMenuSubTrigger>
            <KeenIcon icon="eye" />
            <span className="flex min-w-0 grow items-center gap-2">
              <span className="shrink-0">{railStrings.showLabel}</span>
              <span className="truncate text-xs text-muted-foreground">
                {showSummary(filter, sessionsVisible)}
              </span>
            </span>
          </DropdownMenuSubTrigger>
          <DropdownMenuPortal>
            <DropdownMenuSubContent className="w-52">
              <DropdownMenuLabel>{railStrings.showLabel}</DropdownMenuLabel>
              <DropdownMenuCheckboxItem
                checked={filter.showConversations}
                onCheckedChange={(checked) => onChange({ showConversations: checked === true })}
                // جلوی بسته‌شدنِ منو با هر تیک را می‌گیرد تا سه گزینه در یک
                // بازشدن قابلِ تنظیم باشند (upstream این را ندارد چون
                // آیتم‌هایش رادیویی‌اند و یکی‌یکی انتخاب می‌شوند).
                onSelect={(event) => event.preventDefault()}
              >
                {railStrings.showConversations}
              </DropdownMenuCheckboxItem>
              {sessionsVisible && (
                <>
                  <DropdownMenuCheckboxItem
                    checked={filter.showSessions}
                    onCheckedChange={(checked) => onChange({ showSessions: checked === true })}
                    onSelect={(event) => event.preventDefault()}
                  >
                    {railStrings.showSessions}
                  </DropdownMenuCheckboxItem>
                  <DropdownMenuCheckboxItem
                    checked={filter.showFinished}
                    onCheckedChange={(checked) => onChange({ showFinished: checked === true })}
                    onSelect={(event) => event.preventDefault()}
                  >
                    {railStrings.showFinished}
                  </DropdownMenuCheckboxItem>
                </>
              )}
            </DropdownMenuSubContent>
          </DropdownMenuPortal>
        </DropdownMenuSub>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
