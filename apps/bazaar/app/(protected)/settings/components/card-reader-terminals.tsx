// فاز ۱۱ — مدیریت ترمینال‌های کارتخوان، داخل صفحهٔ تنظیمات فروشگاه.
//
// چند صندوق در یک فروشگاه یعنی چند دستگاه، پس این یک فهرست است نه یک فرم تکی.
'use client'

import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import {
  Badge,
  Button,
  Card,
  CardHeader,
  CardTitle,
  Input,
  KeenIcon,
  Label,
  Switch,
} from '@atlas/ui'
import { apiFetch, jsonBody } from '@/lib/api-fetch'
import {
  CARD_TERMINALS_KEY,
  useCardReaderTerminals,
  type CardReaderDriverName,
  type CardReaderTerminal,
} from '../../pos/hooks/use-card-payment'

const DRIVER_LABEL: Record<CardReaderDriverName, string> = {
  MANUAL: 'دستی (بدون اتصال)',
  MOCK: 'شبیه‌ساز (فقط تست)',
  HTTP_JSON: 'شبکه‌ای — HTTP/JSON',
  TCP_RAW: 'شبکه‌ای — TCP خام',
}

const DRIVER_HELP: Record<CardReaderDriverName, string> = {
  MANUAL: 'اپراتور مبلغ را روی دستگاه می‌زند و شمارهٔ پیگیری را دستی وارد می‌کند. امن‌ترین حالت و پیش‌فرض.',
  MOCK: '⚠️ فقط برای تمرین جریان فروش. هیچ پول واقعی جابه‌جا نمی‌شود.',
  HTTP_JSON: 'مبلغ از راه شبکهٔ محلی به دستگاه فرستاده می‌شود. نیاز به IP و پورت دارد.',
  TCP_RAW: '⚠️ هنوز پیاده‌سازی نشده — قالب پیام دستگاه لازم است.',
}

interface FormState {
  name: string
  driver: CardReaderDriverName
  host: string
  port: string
  terminalCode: string
  merchantCode: string
  authToken: string
  amountUnit: 'RIAL' | 'TOMAN'
  timeoutSeconds: string
  isActive: boolean
  isDefault: boolean
}

const EMPTY_FORM: FormState = {
  name: '',
  driver: 'MANUAL',
  host: '',
  port: '',
  terminalCode: '',
  merchantCode: '',
  authToken: '',
  amountUnit: 'RIAL',
  timeoutSeconds: '90',
  isActive: true,
  isDefault: false,
}

function toPayload(form: FormState) {
  return {
    name: form.name.trim(),
    driver: form.driver,
    host: form.host.trim() || null,
    port: form.port.trim() ? parseInt(form.port, 10) : null,
    terminalCode: form.terminalCode.trim() || null,
    merchantCode: form.merchantCode.trim() || null,
    authToken: form.authToken.trim() || null,
    amountUnit: form.amountUnit,
    timeoutSeconds: parseInt(form.timeoutSeconds || '90', 10) || 90,
    isActive: form.isActive,
    isDefault: form.isDefault,
  }
}

export function CardReaderTerminals() {
  const qc = useQueryClient()
  const { data, isLoading } = useCardReaderTerminals()
  const terminals = data?.data ?? []

  const [editing, setEditing] = useState<string | null>(null)
  const [form, setForm] = useState<FormState>(EMPTY_FORM)
  const [showForm, setShowForm] = useState(false)

  const invalidate = () => qc.invalidateQueries({ queryKey: CARD_TERMINALS_KEY })

  const save = useMutation({
    mutationFn: (input: { id: string | null; form: FormState }) =>
      input.id
        ? apiFetch(`/api/card-reader-terminals/${input.id}`, jsonBody('PATCH', toPayload(input.form)))
        : apiFetch('/api/card-reader-terminals', jsonBody('POST', toPayload(input.form))),
    onSuccess: () => {
      invalidate()
      toast.success('ترمینال ذخیره شد')
      setShowForm(false)
      setEditing(null)
      setForm(EMPTY_FORM)
    },
    onError: (err: Error) => toast.error(err.message),
  })

  const remove = useMutation({
    mutationFn: (id: string) =>
      apiFetch<{ success: true; message?: string }>(`/api/card-reader-terminals/${id}`, {
        method: 'DELETE',
      }),
    onSuccess: (res) => {
      invalidate()
      toast.success(res.message ?? 'ترمینال حذف شد')
    },
    onError: (err: Error) => toast.error(err.message),
  })

  const startEdit = (t: CardReaderTerminal) => {
    setEditing(t.id)
    setForm({
      name: t.name,
      driver: t.driver,
      host: t.host ?? '',
      port: t.port ? String(t.port) : '',
      terminalCode: t.terminalCode ?? '',
      merchantCode: t.merchantCode ?? '',
      // توکن هرگز از API برنمی‌گردد؛ خالی یعنی «دست نزن»
      authToken: '',
      amountUnit: t.amountUnit,
      timeoutSeconds: String(t.timeoutSeconds),
      isActive: t.isActive,
      isDefault: t.isDefault,
    })
    setShowForm(true)
  }

  const isNetworkDriver = form.driver === 'HTTP_JSON' || form.driver === 'TCP_RAW'

  return (
    <Card className="p-5 space-y-4">
      <CardHeader className="px-0 pt-0 flex-row items-center justify-between">
        <CardTitle>کارتخوان‌ها</CardTitle>
        {!showForm && (
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => {
              setEditing(null)
              setForm(EMPTY_FORM)
              setShowForm(true)
            }}
          >
            <KeenIcon icon="plus" className="me-1.5 size-3.5" />
            ترمینال جدید
          </Button>
        )}
      </CardHeader>

      {isLoading ? (
        <p className="text-sm text-muted-foreground">در حال بارگذاری...</p>
      ) : terminals.length === 0 && !showForm ? (
        <p className="text-sm text-muted-foreground">
          هنوز ترمینالی تعریف نشده. بدون ترمینال، پرداخت کارتخوان به‌صورت دستی ثبت می‌شود —
          همان رفتار فعلی.
        </p>
      ) : (
        <div className="space-y-2">
          {terminals.map((t) => (
            <div
              key={t.id}
              className="flex items-center justify-between gap-3 rounded-md border border-border p-3"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-medium text-sm truncate">{t.name}</span>
                  {t.isDefault && (
                    <Badge variant="primary" appearance="light" size="sm">پیش‌فرض</Badge>
                  )}
                  {!t.isActive && (
                    <Badge variant="secondary" appearance="light" size="sm">غیرفعال</Badge>
                  )}
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {DRIVER_LABEL[t.driver]}
                  {t.host && ` · ${t.host}${t.port ? `:${t.port}` : ''}`}
                  {` · ${t.amountUnit === 'RIAL' ? 'ریالی' : 'تومانی'}`}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <Button type="button" variant="outline" size="sm" onClick={() => startEdit(t)}>
                  ویرایش
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  mode="icon"
                  size="icon"
                  aria-label="حذف"
                  disabled={remove.isPending}
                  onClick={() => remove.mutate(t.id)}
                >
                  <KeenIcon icon="trash" className="size-3.5" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {showForm && (
        <div className="space-y-3 rounded-md border border-border p-3">
          <div className="space-y-1.5">
            <Label htmlFor="crt-name">نام</Label>
            <Input
              id="crt-name"
              placeholder="صندوق ۱"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="crt-driver">نوع اتصال</Label>
            <select
              id="crt-driver"
              className="border-input bg-background flex h-9 w-full rounded-md border px-3 text-sm"
              value={form.driver}
              onChange={(e) => setForm({ ...form, driver: e.target.value as CardReaderDriverName })}
            >
              {(Object.keys(DRIVER_LABEL) as CardReaderDriverName[]).map((d) => (
                <option key={d} value={d}>{DRIVER_LABEL[d]}</option>
              ))}
            </select>
            <p className="text-xs text-muted-foreground">{DRIVER_HELP[form.driver]}</p>
          </div>

          {isNetworkDriver && (
            <>
              <div className="flex gap-2">
                <div className="flex-1 space-y-1.5">
                  <Label htmlFor="crt-host">آدرس IP</Label>
                  <Input
                    id="crt-host"
                    dir="ltr"
                    placeholder="192.168.100.50"
                    value={form.host}
                    onChange={(e) => setForm({ ...form, host: e.target.value })}
                  />
                </div>
                <div className="w-28 space-y-1.5">
                  <Label htmlFor="crt-port">پورت</Label>
                  <Input
                    id="crt-port"
                    dir="ltr"
                    placeholder="8080"
                    value={form.port}
                    onChange={(e) => setForm({ ...form, port: e.target.value })}
                  />
                </div>
              </div>

              <div className="flex gap-2">
                <div className="flex-1 space-y-1.5">
                  <Label htmlFor="crt-terminal-code">کد ترمینال</Label>
                  <Input
                    id="crt-terminal-code"
                    dir="ltr"
                    value={form.terminalCode}
                    onChange={(e) => setForm({ ...form, terminalCode: e.target.value })}
                  />
                </div>
                <div className="flex-1 space-y-1.5">
                  <Label htmlFor="crt-merchant-code">کد پذیرنده</Label>
                  <Input
                    id="crt-merchant-code"
                    dir="ltr"
                    value={form.merchantCode}
                    onChange={(e) => setForm({ ...form, merchantCode: e.target.value })}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="crt-token">توکن / کلید مشترک</Label>
                <Input
                  id="crt-token"
                  dir="ltr"
                  type="password"
                  placeholder={editing ? 'برای تغییر، مقدار جدید بزنید' : ''}
                  value={form.authToken}
                  onChange={(e) => setForm({ ...form, authToken: e.target.value })}
                />
                <p className="text-xs text-warning">
                  ⚠️ رمزنگاری‌نشده در دیتابیس ذخیره می‌شود و در پاسخ API برنمی‌گردد.
                </p>
              </div>
            </>
          )}

          <div className="flex gap-2">
            <div className="flex-1 space-y-1.5">
              <Label htmlFor="crt-unit">واحد پول دستگاه</Label>
              <select
                id="crt-unit"
                className="border-input bg-background flex h-9 w-full rounded-md border px-3 text-sm"
                value={form.amountUnit}
                onChange={(e) => setForm({ ...form, amountUnit: e.target.value as 'RIAL' | 'TOMAN' })}
              >
                <option value="RIAL">ریال (×۱۰)</option>
                <option value="TOMAN">تومان</option>
              </select>
            </div>
            <div className="w-32 space-y-1.5">
              <Label htmlFor="crt-timeout">مهلت (ثانیه)</Label>
              <Input
                id="crt-timeout"
                type="number"
                min="5"
                value={form.timeoutSeconds}
                onChange={(e) => setForm({ ...form, timeoutSeconds: e.target.value })}
              />
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
            واحد پول را اشتباه نگذارید — دستگاه ریالی با تنظیم تومانی، ده‌یک مبلغ را می‌گیرد.
          </p>

          <div className="flex items-center justify-between">
            <Label htmlFor="crt-active" className="cursor-pointer text-sm">فعال</Label>
            <Switch
              id="crt-active"
              checked={form.isActive}
              onCheckedChange={(v) => setForm({ ...form, isActive: v })}
            />
          </div>
          <div className="flex items-center justify-between">
            <Label htmlFor="crt-default" className="cursor-pointer text-sm">
              پیش‌فرض این صندوق
            </Label>
            <Switch
              id="crt-default"
              checked={form.isDefault}
              onCheckedChange={(v) => setForm({ ...form, isDefault: v })}
            />
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setShowForm(false)
                setEditing(null)
                setForm(EMPTY_FORM)
              }}
            >
              انصراف
            </Button>
            <Button
              type="button"
              variant="primary"
              size="sm"
              disabled={!form.name.trim() || save.isPending}
              onClick={() => save.mutate({ id: editing, form })}
            >
              {save.isPending ? 'در حال ذخیره...' : 'ذخیرهٔ ترمینال'}
            </Button>
          </div>
        </div>
      )}
    </Card>
  )
}
