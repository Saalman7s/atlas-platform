// سرصفحهٔ پروندهٔ مشتری — نام، گروه، شهر، تلفن، «مشتری از»، مانده حساب.
//
// Source: بلوک هویت ردیف در apps/bazaar/app/(protected)/users/components/user-list.tsx
// (Avatar + AvatarFallback با حروف اول نام) روی قالب Card/CardContent ی
// apps/bazaar/app/(protected)/production/components/production-detail.tsx.
// این همان «کارت هویت» بالای صفحهٔ جزئیات مترونیک است که در این مخزن به این شکل
// رسیده — نسخهٔ vendor روی این ماشین موجود نیست (یافتهٔ کارت ۰۱).
'use client'

import { Avatar, AvatarFallback, Badge, Card, CardContent, KeenIcon } from '@atlas/ui'
import { toJalali } from '@atlas/persian-date'
import { formatToman } from '../../../products/lib/format'
import { BalanceBadge } from '../../components/balance-badge'
import {
  CUSTOMER_GROUP_LABEL,
  CUSTOMER_GROUP_VARIANT,
  CUSTOMER_KIND_LABEL,
} from '../../components/labels'
import type { DemoCustomerWithInvoices } from '../../types'

/**
 * حرف اول نام برای Avatar — Source: `initials` در users/components/user-list.tsx.
 *
 * ⚠️ عمداً **یک** حرف، نه دو حرف اولِ دو واژه مثل نسخهٔ لاتینِ آن منبع: در فارسی
 * حروف به هم می‌چسبند و دو حرفِ کنارِ هم واژه می‌سازند — «هایپرمارکت کوشا» با آن
 * قاعده «هک» در می‌آمد (در مرورگر دیده شد). یک حرف هیچ‌وقت چنین نمی‌شود.
 */
function initials(name: string): string {
  return name.trim()[0] ?? '؟'
}

export function CustomerHeader({ customer }: { customer: DemoCustomerWithInvoices }) {
  return (
    <Card>
      <CardContent className="p-5">
        <div className="flex flex-wrap items-start gap-4">
          <Avatar className="size-14 shrink-0">
            <AvatarFallback className="text-base font-semibold">
              {initials(customer.name)}
            </AvatarFallback>
          </Avatar>

          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-semibold text-foreground">{customer.name}</h2>
              <Badge
                variant={CUSTOMER_GROUP_VARIANT[customer.group]}
                appearance="light"
                size="sm"
              >
                {CUSTOMER_GROUP_LABEL[customer.group]}
              </Badge>
              <Badge variant="secondary" appearance="light" size="sm">
                {CUSTOMER_KIND_LABEL[customer.kind]}
              </Badge>
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <KeenIcon icon="geolocation" className="size-3.5" />
                {customer.city}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <KeenIcon icon="phone" className="size-3.5" />
                <span dir="ltr" className="font-mono">
                  {customer.phone}
                </span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <KeenIcon icon="calendar" className="size-3.5" />
                مشتری از {toJalali(customer.firstPurchaseAt)}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <KeenIcon icon="handcart" className="size-3.5" />
                آخرین خرید {toJalali(customer.lastPurchaseAt)}
              </span>
            </div>

            {customer.note && (
              <p className="mt-1 rounded-lg border border-border bg-muted/40 px-3 py-2 text-xs text-foreground">
                <span className="font-medium text-muted-foreground">یادداشت فروش: </span>
                {customer.note}
              </p>
            )}
          </div>

          <div className="flex flex-col items-start gap-1.5 sm:items-end">
            <span className="text-xs text-muted-foreground">مانده حساب</span>
            <BalanceBadge balance={customer.balance} size="md" />
            <span className="text-[11px] text-muted-foreground">
              جمع خرید {formatToman(customer.totalPurchases)}
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
