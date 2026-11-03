// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/store-client/components/sheets/cart-sheet.tsx
//         (کارتِ هر قلمِ سبد: باکس تصویر + عنوان/SKU در ابتدا، کنترل تعداد و حذف در انتها)
//       + vendor/metronic/metronic-tailwind-react-demos/app/(protected)/store-client/components/common/card4.tsx
//         (سطر «تعداد ×» در ستون انتهایی)
//
// انحراف عمدی (به درخواست سعید، ۱۴۰۵/۰۶/۱۲): ردیف دومِ قیمت (قیمت خط‌خورده + قیمت پس از
// تخفیف) برداشته شد تا هر ردیف کوتاه‌تر شود — سر صندوق تعداد ردیفِ دیده‌شده مهم‌تر از
// تفکیک تخفیفِ تک‌تک اقلام است. صرفه‌جویی روی فیش چاپی مشتری می‌آید، و عدد نهایی هم در
// کارت «جمع فاکتور» هست. باکس تصویر هم از ۹۰×۷۰ به ۴۸×۴۰ کوچک شد، به همان دلیل.
'use client'

import { useState } from 'react'
import { Badge, Button, Card, CardContent, EmptyState, Input, KeenIcon } from '@atlas/ui'
import { useMoney } from '@/hooks/use-money'
import { effectiveUnitPrice } from '../hooks/use-cart'
import type { CartItem } from '../types'

/**
 * ورودی تعداد.
 *
 * ⚠️ عمداً یک «پیش‌نویس» رشته‌ای محلی دارد و مستقیم به `item.qty` بند نیست. باگ واقعی
 * (گزارش سعید ۱۴۰۵/۰۶/۱۲): قبلاً `parseInt(value) || 1` مستقیم به سبد می‌رفت، پس به‌محض
 * اینکه اپراتور فیلد را خالی می‌کرد تا ۴۵ بزند، همان لحظه ۱ برمی‌گشت داخل فیلد و دیگر
 * پاک نمی‌شد. حالا حالت خالی مجاز است و فقط عدد معتبر (≥۱) به سبد می‌رود؛ اگر اپراتور
 * فیلد را خالی رها کند، روی blur به تعداد قبلی برمی‌گردد.
 */
function QtyInput({
  item,
  onQtyChange,
}: {
  item: CartItem
  onQtyChange: (productId: string, qty: number) => void
}) {
  const [draft, setDraft] = useState(String(item.qty))
  const [syncedQty, setSyncedQty] = useState(item.qty)

  // تعداد از بیرون هم عوض می‌شود (اسکن دوبارهٔ همان کالا، بارکد PACK) — ورودی باید همراهش
  // برود. الگوی رسمی React برای «هم‌ترازکردن state با prop» همین تنظیم حین رندر است، نه
  // useEffect؛ با افکت یک رندر اضافه و یک فریم عددِ کهنه دیده می‌شد.
  if (item.qty !== syncedQty) {
    setSyncedQty(item.qty)
    setDraft(String(item.qty))
  }

  return (
    <Input
      type="number"
      min={1}
      className="w-20 text-center text-base font-bold tabular-nums"
      aria-label={`تعداد ${item.productName}`}
      value={draft}
      onChange={(e) => {
        const raw = e.target.value
        setDraft(raw)
        const parsed = Number.parseInt(raw, 10)
        if (Number.isFinite(parsed) && parsed >= 1) onQtyChange(item.productId, parsed)
      }}
      onFocus={(e) => e.currentTarget.select()}
      onBlur={() => {
        const parsed = Number.parseInt(draft, 10)
        if (!Number.isFinite(parsed) || parsed < 1) setDraft(String(item.qty))
      }}
    />
  )
}

interface CartItemsProps {
  items: CartItem[]
  onQtyChange: (productId: string, qty: number) => void
  onRemove: (productId: string) => void
  /**
   * فاز ۱۹ پ۳: کلید «اشانتیون» فقط برای مدیر (`ADMIN`/`SUPER_ADMIN`) رندر می‌شود.
   * 🔴 این کنترل دسترسی نیست — گیت واقعی ۴۰۳ سمت سرور است (`canSubmitFreebieLines`,
   * کارت ۱۷)؛ پنهان‌کردنش فقط اپراتور را به کاری که رد می‌شود دعوت نمی‌کند، همان
   * الگوی تخفیف دستی در `pos-totals.tsx`.
   */
  canMarkFreebie: boolean
  onToggleFreebie: (productId: string) => void
}

export function CartItems({
  items,
  onQtyChange,
  onRemove,
  canMarkFreebie,
  onToggleFreebie,
}: CartItemsProps) {
  const { formatMoney: fmt } = useMoney()

  if (items.length === 0) {
    // همان EmptyState مشترکی که بقیهٔ صفحه‌های بازار استفاده می‌کنند
    return (
      <EmptyState
        title="سبد خالی است"
        description="بارکد کالا را اسکن کنید یا نام آن را در فیلد بالا تایپ کنید"
        illustration="1"
      />
    )
  }

  return (
    <div className="grid sm:grid-cols-1 gap-2.5">
      {items.map((item) => (
        <Card key={item.productId}>
          <CardContent className="flex items-center flex-wrap justify-between gap-3 p-2 pe-4">
            <div className="flex items-center gap-3 min-w-0">
              {/* TODO: در Metronic این باکس تصویر کالاست — محصولات بازار هنوز فیلد
                  تصویر ندارند: <img src={...} className="h-10" alt="img" /> */}
              <Card className="flex items-center justify-center bg-accent/50 h-10 w-12 shadow-none shrink-0">
                <KeenIcon icon="basket" className="size-4 text-muted-foreground" />
              </Card>

              <div className="flex flex-col gap-0.5 min-w-0">
                {/* TODO: در Metronic عنوان یک <Link> به جزئیات کالاست — سر صندوق نباید
                    اپراتور وسط فروش از صفحه خارج شود، پس فعلاً متن ساده است. */}
                <span className="text-sm font-medium text-mono leading-5.5 truncate">{item.productName}</span>

                <div className="flex items-center gap-1.5">
                  {/* سبدِ «ادامه خرید» SKU ندارد (فاکتور آن را اسنپ‌شات نمی‌کند) */}
                  {item.sku && (
                    <span className="text-xs font-normal text-secondary-foreground font-mono" dir="ltr">
                      {item.sku}
                    </span>
                  )}
                  {/* ⚠️ قلم اشانتیون و قلمِ ۱۰۰٪ تخفیف‌خورده باید در یک نگاه از هم جدا
                      باشند — سر صندوق مبنای ممیزی شیفت همین است. تخفیف: نشانِ
                      `destructive` با درصد. اشانتیون: نشانِ `info` با واژهٔ «اشانتیون» و
                      بی‌هیچ درصدی (درصد تخفیفِ قلمِ اشانتیون هم بی‌اثر است، پس نمایشش
                      گمراه‌کننده بود). همین تفکیک سمت داده هم هست: قلم تخفیف‌دار
                      `discountLabel` دارد و اشانتیون ندارد (کارت ۱۷). */}
                  {item.isFreebie ? (
                    <Badge size="sm" variant="info" appearance="light" className="shrink-0">
                      <KeenIcon icon="gift" className="size-3" />
                      اشانتیون
                    </Badge>
                  ) : (
                    item.discountPercent > 0 && (
                      <Badge size="sm" variant="destructive" appearance="light" className="shrink-0">
                        {item.discountPercent}٪
                      </Badge>
                    )
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              {/* مبلغ قلم اشانتیون صفر است، نه قیمت کالا — همان عددی که فاکتور و فیش
                  نشان می‌دهند (کارت ۱۷ چهار فیلد قیمتی را سمت سرور صفر می‌کند).
                  ⚠️ کارت ۱۸c بند ۲: تا رسیدن قیمت از سرور صفرِ نمایشی هرگز نشان داده
                  نمی‌شود — صفر این‌جا یعنی «رایگان»، نه «قیمت هنوز نیامده». */}
              {item.priceLoading ? (
                <span
                  className="text-xs font-normal text-secondary-foreground whitespace-nowrap flex items-center gap-1.5"
                  data-testid={`pos-cart-price-loading-${item.productId}`}
                >
                  <span
                    aria-hidden
                    className="size-3 rounded-full border-2 border-muted-foreground/30 border-t-primary animate-spin"
                  />
                  در حال دریافت قیمت...
                </span>
              ) : (
                <span className="text-xs font-normal text-secondary-foreground whitespace-nowrap">
                  {item.qty}&nbsp;×&nbsp;{fmt(effectiveUnitPrice(item))}
                </span>
              )}

              {/* Metronic این‌جا یک Select با تعدادهای ۱ تا ۴ دارد؛ سر صندوق تعداد کران
                  بالا ندارد (بارکد PACK هم می‌تواند ۷۲ عدد اضافه کند)، پس <Input type="number"> */}
              <QtyInput item={item} onQtyChange={onQtyChange} />
              {item.unit && (
                <span className="text-xs text-secondary-foreground hidden sm:inline">{item.unit}</span>
              )}

              {/* کلید اشانتیون — کنار همان کنترل‌های خودِ قلم (تعداد/حذف)، چون تصمیمی
                  در سطح قلم است، نه در سطح فاکتور مثل «تخفیف دستی» که در کارت جمع
                  فاکتور نشسته. مدیرِ فعال‌بودن را با حالت `primary` می‌بیند و
                  `aria-pressed` هم همان را به صفحه‌خوان می‌گوید. */}
              {canMarkFreebie && (
                <Button
                  size="sm"
                  variant={item.isFreebie ? 'primary' : 'outline'}
                  mode="icon"
                  aria-pressed={item.isFreebie}
                  aria-label={item.isFreebie ? `برداشتن اشانتیون ${item.productName}` : `اشانتیون کردن ${item.productName}`}
                  title={item.isFreebie ? 'برداشتن علامت اشانتیون' : 'اشانتیون (مبلغ ۰)'}
                  disabled={item.priceLoading}
                  onClick={() => onToggleFreebie(item.productId)}
                >
                  <KeenIcon icon="gift" className="size-3.5" />
                </Button>
              )}

              <Button
                size="sm"
                variant="outline"
                mode="icon"
                aria-label={`حذف ${item.productName}`}
                onClick={() => onRemove(item.productId)}
              >
                <KeenIcon icon="trash" className="size-3.5" />
              </Button>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
