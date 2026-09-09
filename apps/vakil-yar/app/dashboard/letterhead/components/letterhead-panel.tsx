'use client'

import { useState } from 'react'
import {
  Card, CardContent, CardHeader, CardTitle, Badge, Button, Input, Label, Textarea, KeenIcon,
  Tabs, TabsList, TabsTrigger, SampleDataNotice, comingSoonToast, ComingSoonBadge,
} from '@atlas/ui'

const TEMPLATES = [
  { key: 'default', title: 'سربرگ پیش‌فرض سامانه', hint: 'برای کارآموزان و کاربران طرح پایه' },
  { key: 'formal', title: 'سربرگ رسمی مؤسسه', hint: 'با لوگو و اطلاعات دفتر' },
  { key: 'custom', title: 'سربرگ اختصاصی (بارگذاری‌شده)', hint: 'طرح پایه‌یک به بالا' },
]

export function LetterheadPanel() {
  const [tpl, setTpl] = useState('default')
  const [title, setTitle] = useState('لایحه‌ی دفاعیه')
  const [body, setBody] = useState(
    'ریاست محترم شعبه ۱۴ دادگاه عمومی حقوقی مشهد\n\nبا سلام و احترام، در خصوص پرونده‌ی کلاسه ۱۴۰۵۰۹۹۸۷۳۴۰۰۱۲۳ به وکالت از خواهان، مراتب ذیل را به استحضار می‌رساند …',
  )

  return (
    <div className="space-y-5">
      <SampleDataNotice />

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="space-y-5">
          <Card>
            <CardHeader><CardTitle>انتخاب قالب</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {TEMPLATES.map((t) => (
                <button
                  key={t.key}
                  onClick={() => setTpl(t.key)}
                  className={`w-full rounded-lg border p-3 text-start transition-colors ${
                    tpl === t.key ? 'border-primary bg-primary/5' : 'border-border hover:bg-muted/50'
                  }`}
                >
                  <p className="text-sm font-medium">{t.title}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">{t.hint}</p>
                </button>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle>مهر وکالت</CardTitle>
              <Badge variant="success" appearance="light" size="sm">بارگذاری‌شده</Badge>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex h-28 items-center justify-center rounded-lg border border-dashed border-input bg-muted/30">
                <div className="flex size-20 items-center justify-center rounded-full border-2 border-primary/40 text-center text-[9px] leading-3 text-primary/70">
                  مهر و امضای<br />وکیل دادگستری
                </div>
              </div>
              <Button variant="outline" size="sm" className="w-full" onClick={() => comingSoonToast('بارگذاری مهر')}>
                <KeenIcon icon="cloud-add" /> بارگذاری تصویر مهر
              </Button>
              <Button variant="outline" size="sm" className="w-full" onClick={() => comingSoonToast('بارگذاری سربرگ اختصاصی')}>
                <KeenIcon icon="picture" /> بارگذاری سربرگ اختصاصی
              </Button>
            </CardContent>
          </Card>
        </div>

        <Card className="lg:col-span-2">
          <CardHeader className="flex-row items-center justify-between gap-3">
            <CardTitle>پیش‌نمایش سند</CardTitle>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" onClick={() => comingSoonToast('خروجی PDF')}>
                <KeenIcon icon="file-down" /> خروجی PDF
              </Button>
              <Button size="sm" variant="outline" onClick={() => comingSoonToast('چاپ')}>
                <KeenIcon icon="printer" /> چاپ
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>عنوان سند</Label>
                <Input value={title} onChange={(e) => setTitle(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>شماره و تاریخ</Label>
                <Input defaultValue="۱۴۰۵/۰۶/۱۹ — شماره ۱۰۲۴" />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>متن</Label>
              <Textarea rows={5} value={body} onChange={(e) => setBody(e.target.value)} />
            </div>

            <div className="rounded-xl border border-border bg-card p-6 text-card-foreground shadow-sm">
              <div className="flex items-start justify-between border-b border-border pb-3">
                <div>
                  <p className="text-sm font-bold">دفتر وکالت — سیدمحمد حسینی</p>
                  <p className="text-[11px] text-muted-foreground">وکیل پایه یک دادگستری · پروانه ۱۲۳۴۵</p>
                </div>
                <div className="text-end text-[11px] text-muted-foreground">
                  <p>مشهد، بلوار سجاد</p>
                  <p>۰۵۱-۳۷۶۰۰۰۰۰</p>
                </div>
              </div>
              <p className="mt-4 text-center text-sm font-bold">{title}</p>
              <p className="mt-3 whitespace-pre-line text-[12px] leading-6">{body}</p>
              <div className="mt-6 flex justify-start">
                <div className="flex size-20 items-center justify-center rounded-full border-2 border-border text-center text-[8px] leading-3 text-muted-foreground">
                  مهر و امضای<br />وکیل دادگستری
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <span>ویرایشگر پیشرفته و قالب‌های آماده‌ی لایحه</span>
              <ComingSoonBadge expectedSprint="۲" />
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
