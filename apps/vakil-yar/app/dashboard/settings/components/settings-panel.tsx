// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/account/home/settings-*
'use client'

import {
  Card, CardContent, CardHeader, CardTitle, Button, Input, Label, Switch, KeenIcon,
  ComingSoonBadge, comingSoonToast,
} from '@atlas/ui'
import { branding } from '@/config/branding'

// سرویس‌های آینده — کلید هرکدام غیرفعال است و کلیک روی آن همان توست یکدست را می‌دهد
const FUTURE_SERVICES = [
  { key: 'skyroom', title: 'سرویس جلسات تصویری (اسکای‌روم)', hint: 'برای مشاوره‌ی تصویری با موکل', sprint: '۲' },
  { key: 'gateway', title: 'درگاه پرداخت زیبال', hint: 'برای فروش اشتراک و دریافت حق‌الوکاله آنلاین', sprint: '۲' },
  { key: 'ai', title: 'سرویس هوش مصنوعی', hint: 'دستیار روزانه، تحلیل پرونده و تبدیل گفتار به متن', sprint: '۲' },
  { key: 'stt', title: 'تبدیل گفتار به متن فارسی', hint: 'برای یادداشت صوتی پس از جلسه', sprint: '۳' },
]

export function SettingsPanel({ userName }: { userName: string }) {
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <Card>
        <CardHeader><CardTitle>اطلاعات دفتر</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <div className="space-y-1.5"><Label>نام دفتر / مؤسسه</Label><Input defaultValue="دفتر وکالت سیدمحمد حسینی" /></div>
          <div className="space-y-1.5"><Label>وکیل مسئول</Label><Input defaultValue={userName} /></div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5"><Label>تلفن دفتر</Label><Input defaultValue={branding.supportPhone} dir="ltr" /></div>
            <div className="space-y-1.5"><Label>شهر</Label><Input defaultValue="مشهد" /></div>
          </div>
          <div className="space-y-1.5"><Label>نشانی</Label><Input defaultValue="بلوار سجاد، ساختمان وکلا، طبقه ۳" /></div>
          <Button size="sm" onClick={() => comingSoonToast('ذخیره‌ی اطلاعات دفتر')}>ذخیره</Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>اعلان‌ها</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {[
            { label: 'یادآوری پیامکی جلسه‌ی دادگاه', hint: 'یک روز پیش از جلسه', on: true },
            { label: 'یادآوری مهلت‌های قانونی', hint: 'سه روز پیش از پایان مهلت', on: true },
            { label: 'اطلاع‌رسانی به موکل', hint: 'پیامک تغییر وضعیت پرونده به موکل', on: false },
            { label: 'خلاصه‌ی روزانه‌ی دستیار', hint: 'هر روز ساعت ۷ صبح', on: true },
          ].map((n) => (
            <div key={n.label} className="flex items-center justify-between rounded-lg border border-border p-3">
              <div>
                <p className="text-sm font-medium">{n.label}</p>
                <p className="text-xs text-muted-foreground">{n.hint}</p>
              </div>
              <Switch defaultChecked={n.on} />
            </div>
          ))}
        </CardContent>
      </Card>

      <Card className="lg:col-span-2">
        <CardHeader><CardTitle>سرویس‌های متصل</CardTitle></CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2">
          {FUTURE_SERVICES.map((s) => (
            <div key={s.key} className="flex items-center justify-between gap-3 rounded-lg border border-dashed border-input p-3">
              <div>
                <p className="flex items-center gap-2 text-sm font-medium">
                  {s.title}
                  <ComingSoonBadge expectedSprint={s.sprint} />
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">{s.hint}</p>
              </div>
              <Switch disabled onClick={() => comingSoonToast(s.title, s.sprint)} />
            </div>
          ))}
        </CardContent>
      </Card>

      <Card className="lg:col-span-2">
        <CardHeader><CardTitle>درباره‌ی سامانه</CardTitle></CardHeader>
        <CardContent className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-muted-foreground">
          <span className="flex items-center gap-1.5"><KeenIcon icon="information-2" className="text-base" />{branding.name}</span>
          <span>{branding.tagline}</span>
          <span>دامنه: {branding.domain}</span>
          <span>پشتیبانی: {branding.supportPhone}</span>
        </CardContent>
      </Card>
    </div>
  )
}
