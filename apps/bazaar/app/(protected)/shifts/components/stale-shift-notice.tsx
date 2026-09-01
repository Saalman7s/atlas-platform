// هشدار «شیفت از روز قبل باز مانده» + دکمهٔ بستنش.
//
// محرک از میدان (۱۴۰۵/۰۶/۱۱): روی نصب تعاونی یک شیفت از ۳۱ مرداد باز مانده بود.
// چون شیفت باز، «شیفت فعال» شمرده می‌شود، فروش روزهای بعد بی‌صدا به آن می‌چسبید و
// شمارش کشو معنایش را از دست می‌داد — و هیچ‌جا هشداری نبود. اپراتور هم راهی نداشت
// جز اینکه خودش یادش بیفتد.
'use client'

import { Alert, AlertIcon, AlertTitle, AlertToolbar, Button, KeenIcon } from '@atlas/ui'
import { staleShiftDays } from '@/lib/shift/is-stale-shift'

interface Props {
  openedAt: string
  onClose: () => void
}

export function StaleShiftNotice({ openedAt, onClose }: Props) {
  const days = staleShiftDays(openedAt)
  const opened = new Date(openedAt).toLocaleString('fa-IR', { dateStyle: 'full', timeStyle: 'short' })

  return (
    <Alert variant="warning" appearance="light" data-testid="stale-shift-notice">
      <AlertIcon><KeenIcon icon="information-2" /></AlertIcon>
      <AlertTitle>
        شیفت شما از {opened} هنوز باز است
        {days > 0 && ` — ${days.toLocaleString('fa-IR')} روز`}.
        <span className="mt-1 block text-xs font-normal">
          تا وقتی این شیفت بسته نشود، فروش‌های امروز به همین شیفت ثبت می‌شود و شمارش کشو
          درست درنمی‌آید. اول این را ببندید، بعد شیفت امروز را باز کنید.
        </span>
      </AlertTitle>
      <AlertToolbar>
        <Button variant="destructive" size="sm" onClick={onClose} data-testid="stale-shift-close">
          <KeenIcon icon="lock" className="me-1.5 size-3.5" />
          بستن شیفت قبلی
        </Button>
      </AlertToolbar>
    </Alert>
  )
}
