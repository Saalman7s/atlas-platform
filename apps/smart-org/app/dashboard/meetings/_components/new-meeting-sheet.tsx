'use client'

// Source: vendor/metronic/metronic-tailwind-react-concepts/app/crm/notes/
// new-notes-sheet.tsx — شکل Sheet (Header با آیکن + Body ی ScrollArea +
// Footer با لغو/ثبت) و انتخاب چندتایی ی حاضران (Popover + Command +
// Badge/BadgeButton + ButtonArrow، خط ۳۶۲–۵۰۵ ی مرجع).
//
// drift های عمدی:
//  • `@/components/ui/*` ⇒ `@atlas/ui` (قاعده‌ی ۵).
//  • react-hook-form + zod حذف: در این اپ نصب نیست؛ همان الگوی state +
//    `validate()` ی `projects/_components/new-project-sheet.tsx`.
//  • فیلدهای mock ی CRM (domain، priority، category، employeeRange، تاریخ
//    سررسید، سوئیچ «Create more notes») حذف نشده‌اند بلکه TODO شده‌اند؛
//    جایشان فیلدهای واقعی ی `Meeting` آمده: نوع، عنوان، دستور/سرفصل،
//    حاضران (عضو + مهمان بیرونی)، منبع صدا، محرمانه، و تیک رضایت §۵.
//  • Avatar ی کاربران مترونیک حذف شد: `Membership` در این اپ عکس ندارد
//    (`AvatarFallback` با حرف اول نام جایش است).
//  • «دستور جلسه/سرفصل» یک `Textarea` با `<DictationButton>` است (§۲.۴:
//    هر ورودی متنی پنل با یک خط دیکته می‌گیرد).
import { useCallback, useMemo, useState, useSyncExternalStore } from 'react'
import { useRouter } from 'next/navigation'
import { GalleryVerticalEnd, Lock, MonitorSpeaker, Mic, Plus, X } from 'lucide-react'
import { toast } from 'sonner'
import {
  Alert,
  AlertContent,
  AlertDescription,
  AlertIcon,
  AlertTitle,
  Avatar,
  AvatarFallback,
  Badge,
  BadgeButton,
  Button,
  ButtonArrow,
  Checkbox,
  Command,
  CommandCheck,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  Input,
  Label,
  Popover,
  PopoverContent,
  PopoverTrigger,
  RadioGroup,
  RadioGroupItem,
  ScrollArea,
  Sheet,
  SheetBody,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  Switch,
  Textarea,
} from '@atlas/ui'
import { DictationButton, canCaptureTabAudio } from '@atlas/voice/client'
import {
  CONSENT_ANNOUNCEMENT,
  CONSENT_CHECKBOX_LABEL,
  FALLBACK_ERRORS,
  MEETING_KIND_LABELS,
  MEETING_KIND_OPTIONS,
  isClassKind,
  readApiMessage,
} from '../_strings'
import type { MeetingApiErrorBody, MeetingKindValue, MemberOption } from '../_types'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  members: MemberOption[]
  currentMembershipId: string
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null
  return <p className="mt-1 text-xs text-destructive">{message}</p>
}

const KIND_HINTS: Record<MeetingKindValue, string> = {
  MEETING: 'صورتجلسه، مصوبه و تسک',
  CLASS_TEACH: 'سؤال برای سنجش دانشجو و نکته‌ی جاافتاده نسبت به سرفصل',
  CLASS_LEARN: 'جزوه، واژگان و سؤال برای پرسیدن از استاد',
}

/** `getDisplayMedia` فقط در مرورگر و فقط روی دسکتاپ هست. با
 * `useSyncExternalStore` خوانده می‌شود و نه با `useEffect`+`setState`:
 * `getServerSnapshot` ی `false` هم hydration mismatch نمی‌دهد و هم rerender
 * آبشاری نمی‌سازد (قاعده‌ی `react-hooks/set-state-in-effect`). این قابلیت
 * در عمر صفحه عوض نمی‌شود، پس `subscribe` کاری ندارد. */
const noopSubscribe = () => () => {}

function useTabAudioAvailable(): boolean {
  return useSyncExternalStore(
    noopSubscribe,
    () => canCaptureTabAudio(),
    () => false,
  )
}

export function NewMeetingSheet({ open, onOpenChange, members, currentMembershipId }: Props) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      {/* فرم در یک کامپوننت جدا است تا با بسته شدن Sheet (که رادیکس
          محتوایش را unmount می‌کند) خودش ریست شود — بی هیچ effect ی
          «با باز شدن، فیلدها را پاک کن». */}
      <NewMeetingForm
        onOpenChange={onOpenChange}
        members={members}
        currentMembershipId={currentMembershipId}
      />
    </Sheet>
  )
}

function NewMeetingForm({
  onOpenChange,
  members,
  currentMembershipId,
}: Omit<Props, 'open'>) {
  const router = useRouter()

  const [kind, setKind] = useState<MeetingKindValue>('MEETING')
  const [title, setTitle] = useState('')
  const [agenda, setAgenda] = useState('')
  // سازنده‌ی جلسه خودش حاضر است — پیش‌فرض انتخاب‌شده، تا کسی جلسه‌ای نسازد
  // که خودش در فهرست حاضرانش نیست (دسترسی §۵ به همین بسته است؛ سازنده از
  // راه `createdByMembershipId` هم دسترسی دارد، این فقط فهرست حاضران را
  // درست نگه می‌دارد).
  const [selectedMembers, setSelectedMembers] = useState<string[]>([currentMembershipId])
  const [externalNames, setExternalNames] = useState<string[]>([])
  const [externalDraft, setExternalDraft] = useState('')
  const [requestedSource, setRequestedSource] = useState<'MIC' | 'TAB'>('MIC')
  const [confidential, setConfidential] = useState(false)
  const [consent, setConsent] = useState(false)
  const [memberPickerOpen, setMemberPickerOpen] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [submitting, setSubmitting] = useState(false)

  const tabAudioAvailable = useTabAudioAvailable()
  // مشتق، نه state ی دوم: اگر مرورگر صدای تب نمی‌دهد، انتخاب `TAB` هرگز
  // معتبر نمی‌شود (گزینه‌اش هم رندر نشده).
  const audioSource: 'MIC' | 'TAB' = tabAudioAvailable ? requestedSource : 'MIC'

  const memberById = useMemo(() => {
    const map = new Map<string, MemberOption>()
    for (const m of members) map.set(m.membershipId, m)
    return map
  }, [members])

  const toggleMember = useCallback((membershipId: string) => {
    setSelectedMembers((prev) =>
      prev.includes(membershipId) ? prev.filter((v) => v !== membershipId) : [...prev, membershipId],
    )
  }, [])

  const addExternal = useCallback(() => {
    const name = externalDraft.trim()
    if (!name) return
    setExternalNames((prev) => (prev.includes(name) ? prev : [...prev, name]))
    setExternalDraft('')
  }, [externalDraft])

  const appendAgenda = useCallback((text: string) => {
    setAgenda((prev) => (prev.trim() ? `${prev}\n${text}` : text))
  }, [])

  function validate(): boolean {
    const errs: Record<string, string> = {}
    if (title.trim().length < 2) errs.title = 'عنوان الزامی است (حداقل ۲ نویسه)'
    if (!consent) errs.consent = 'بی تیک رضایت، ضبط شروع نمی‌شود (قاعده‌ی حریم خصوصی)'
    setErrors(errs)
    return Object.keys(errs).length === 0
  }

  async function handleSubmit() {
    if (!validate()) return
    setSubmitting(true)
    try {
      const res = await fetch('/api/meetings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind,
          title: title.trim(),
          agenda: agenda.trim() || undefined,
          audioSource,
          confidential,
          consent: true,
          attendees: [
            ...selectedMembers.map((membershipId) => ({ membershipId })),
            ...externalNames.map((externalName) => ({ externalName })),
          ],
        }),
      })
      if (!res.ok) {
        // پیام فارسی خود سرور (رضایت، عضو نبودن یک حاضر، …) نشان داده می‌شود.
        toast.error(await readApiMessage(res, FALLBACK_ERRORS.create))
        setSubmitting(false)
        return
      }
      const body = (await res.json()) as { meeting?: { id?: string } } & MeetingApiErrorBody
      const id = body.meeting?.id
      if (!id) {
        toast.error(FALLBACK_ERRORS.create)
        setSubmitting(false)
        return
      }
      onOpenChange(false)
      // فهرست پشت سر هم تازه می‌شود (صفحه server component است) و بعد به
      // صفحه‌ی زنده می‌رویم — §۲: ساخت جلسه یعنی «حالا ضبط کن».
      router.refresh()
      router.push(`/dashboard/meetings/${id}`)
    } catch {
      toast.error(FALLBACK_ERRORS.create)
      setSubmitting(false)
    }
  }

  const agendaLabel = isClassKind(kind) ? 'سرفصل کلاس (اختیاری)' : 'دستور جلسه (اختیاری)'
  const agendaPlaceholder = isClassKind(kind)
    ? 'هر سرفصل در یک خط — دستیار نکته‌ی جاافتاده را با همین می‌سنجد'
    : 'هر بند دستور جلسه در یک خط'

  return (
    <SheetContent className="w-full sm:w-[600px] sm:max-w-none" side="left">
      <SheetHeader>
        <SheetTitle className="flex items-center gap-2.5">
          <GalleryVerticalEnd className="size-4 text-primary" />
          جلسه‌ی تازه
        </SheetTitle>
      </SheetHeader>
      <SheetBody className="py-0">
        <ScrollArea className="h-[calc(100dvh-11.75rem)] pe-2">
          <div className="space-y-6 px-1 py-4">
            {/* نوع — §۲.۳ */}
            <div className="flex flex-col gap-2.5">
              <Label>نوع</Label>
              <RadioGroup
                value={kind}
                onValueChange={(value) => setKind(value as MeetingKindValue)}
                className="gap-2.5"
              >
                {MEETING_KIND_OPTIONS.map((value) => (
                  <Label
                    key={value}
                    htmlFor={`meeting-kind-${value}`}
                    className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-border p-3 has-[[data-state=checked]]:border-primary"
                  >
                    <RadioGroupItem value={value} id={`meeting-kind-${value}`} className="mt-0.5" />
                    <span className="flex flex-col gap-1">
                      <span className="text-sm font-medium text-foreground">{MEETING_KIND_LABELS[value]}</span>
                      <span className="text-xs text-muted-foreground">{KIND_HINTS[value]}</span>
                    </span>
                  </Label>
                ))}
              </RadioGroup>
            </div>

            {/* عنوان */}
            <div className="flex flex-col gap-2.5">
              <Label htmlFor="meeting-title">عنوان</Label>
              <Input
                id="meeting-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={isClassKind(kind) ? 'مثال: کلاس حسابداری — جلسه‌ی سوم' : 'مثال: جلسه‌ی هفتگی فروش'}
              />
              <FieldError message={errors.title} />
            </div>

            {/* دستور جلسه / سرفصل — با دیکته (§۲.۴) */}
            <div className="flex flex-col gap-2.5">
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="meeting-agenda">{agendaLabel}</Label>
                <DictationButton
                  onText={appendAgenda}
                  onError={(message) => toast.error(message)}
                  transcribeUrl="/api/voice/transcribe"
                />
              </div>
              <Textarea
                id="meeting-agenda"
                rows={5}
                value={agenda}
                onChange={(e) => setAgenda(e.target.value)}
                placeholder={agendaPlaceholder}
              />
            </div>

            {/* حاضران — عضو محیط کاری (چندانتخابی) */}
            <div className="flex flex-col gap-2.5">
              <Label>حاضران (اعضای محیط کاری)</Label>
              <Popover open={memberPickerOpen} onOpenChange={setMemberPickerOpen}>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    role="combobox"
                    mode="input"
                    aria-expanded={memberPickerOpen}
                    autoHeight
                    placeholder={selectedMembers.length === 0}
                    className="w-full"
                  >
                    {selectedMembers.length === 0 && <span>انتخاب حاضران…</span>}
                    <div className="flex flex-wrap gap-1 pe-2.5">
                      {selectedMembers.map((membershipId) => {
                        const member = memberById.get(membershipId)
                        if (!member) return null
                        return (
                          <Badge key={membershipId} variant="outline" className="gap-1.5 pe-1">
                            <Avatar className="size-4">
                              <AvatarFallback className="text-[10px]">
                                {member.fullName.trim().charAt(0)}
                              </AvatarFallback>
                            </Avatar>
                            <span className="font-medium">{member.fullName}</span>
                            <BadgeButton
                              onClick={(e) => {
                                e.stopPropagation()
                                toggleMember(membershipId)
                              }}
                            >
                              <X />
                            </BadgeButton>
                          </Badge>
                        )
                      })}
                    </div>
                    <ButtonArrow />
                  </Button>
                </PopoverTrigger>
                <PopoverContent align="start" className="w-[320px] p-0">
                  <Command>
                    <CommandInput placeholder="جستجوی عضو…" />
                    <CommandList>
                      <ScrollArea viewportClassName="max-h-[300px] [&>div]:block!">
                        <CommandEmpty>عضوی پیدا نشد.</CommandEmpty>
                        <CommandGroup>
                          {members.map((member) => (
                            <CommandItem
                              key={member.membershipId}
                              value={member.fullName}
                              onSelect={() => toggleMember(member.membershipId)}
                            >
                              <div className="flex items-center gap-2">
                                <Avatar className="size-7">
                                  <AvatarFallback>{member.fullName.trim().charAt(0)}</AvatarFallback>
                                </Avatar>
                                <div className="flex flex-col">
                                  <span className="text-sm">{member.fullName}</span>
                                  {member.jobTitle && (
                                    <span className="text-xs text-muted-foreground">{member.jobTitle}</span>
                                  )}
                                </div>
                              </div>
                              {selectedMembers.includes(member.membershipId) && <CommandCheck />}
                            </CommandItem>
                          ))}
                        </CommandGroup>
                      </ScrollArea>
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>
              <p className="text-[11px] text-muted-foreground">
                فقط حاضرانِ عضو، دبیر و مالک محیط کاری این جلسه را می‌بینند.
              </p>
            </div>

            {/* مهمان بیرونی — نام آزاد */}
            <div className="flex flex-col gap-2.5">
              <Label htmlFor="meeting-external">مهمان بیرونی (اختیاری)</Label>
              <div className="flex items-center gap-2">
                <Input
                  id="meeting-external"
                  value={externalDraft}
                  onChange={(e) => setExternalDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      addExternal()
                    }
                  }}
                  placeholder="نام مهمانی که عضو سامانه نیست"
                />
                <Button variant="outline" mode="icon" onClick={addExternal} title="افزودن مهمان">
                  <Plus />
                </Button>
              </div>
              {externalNames.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {externalNames.map((name) => (
                    <Badge key={name} variant="secondary" className="gap-1.5 pe-1">
                      {name}
                      <BadgeButton onClick={() => setExternalNames((prev) => prev.filter((n) => n !== name))}>
                        <X />
                      </BadgeButton>
                    </Badge>
                  ))}
                </div>
              )}
            </div>

            {/* منبع صدا — §۱ «منبع صدا» */}
            <div className="flex flex-col gap-2.5">
              <Label>منبع صدا</Label>
              <RadioGroup
                value={audioSource}
                onValueChange={(value) => setRequestedSource(value as 'MIC' | 'TAB')}
                className="gap-2.5"
              >
                <Label
                  htmlFor="meeting-source-mic"
                  className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-border p-3 has-[[data-state=checked]]:border-primary"
                >
                  <RadioGroupItem value="MIC" id="meeting-source-mic" className="mt-0.5" />
                  <span className="flex flex-col gap-1">
                    <span className="flex items-center gap-1.5 text-sm font-medium text-foreground">
                      <Mic className="size-3.5" /> میکروفون
                    </span>
                    <span className="text-xs text-muted-foreground">جلسه یا کلاس حضوری</span>
                  </span>
                </Label>
                {/* صدای تب فقط وقتی `getDisplayMedia` هست (دسکتاپ Chrome/Edge) */}
                {tabAudioAvailable && (
                  <Label
                    htmlFor="meeting-source-tab"
                    className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-border p-3 has-[[data-state=checked]]:border-primary"
                  >
                    <RadioGroupItem value="TAB" id="meeting-source-tab" className="mt-0.5" />
                    <span className="flex flex-col gap-1">
                      <span className="flex items-center gap-1.5 text-sm font-medium text-foreground">
                        <MonitorSpeaker className="size-3.5" /> صدای تب مرورگر
                      </span>
                      <span className="text-xs text-muted-foreground">
                        جلسه یا کلاس آنلاین؛ هنگام انتخاب تب، گزینه‌ی «اشتراک صدای تب» را بزنید
                      </span>
                    </span>
                  </Label>
                )}
              </RadioGroup>
              {!tabAudioAvailable && (
                <p className="text-[11px] text-muted-foreground">
                  این مرورگر صدای تب را نمی‌دهد (فقط کروم/اج دسکتاپ)؛ تنها میکروفون در دسترس است.
                </p>
              )}
              {/* TODO (§۱، کارت ۶): منبع «بارگذاری فایل» (`UPLOAD`) — فقط
                  برای پس از جلسه، با route ی `[id]/upload` ی کارت ۶. */}
            </div>

            {/* محرمانه — §۵ */}
            <div className="flex items-center justify-between gap-2.5 rounded-lg border border-border p-3">
              <Label htmlFor="meeting-confidential" className="flex cursor-pointer items-start gap-2.5">
                <Lock className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" />
                <span className="flex flex-col gap-1">
                  <span className="text-sm font-medium text-foreground">محرمانه</span>
                  <span className="text-xs text-muted-foreground">
                    رونویسی و خلاصه فقط روی سرور خود دفتر انجام می‌شود (بی ایستگاه ابری).
                  </span>
                </span>
              </Label>
              <Switch
                id="meeting-confidential"
                checked={confidential}
                onCheckedChange={setConfidential}
                size="sm"
              />
            </div>

            {/* رضایت — §۵، الزامی */}
            <Alert variant="warning" appearance="light">
              <AlertIcon>
                <Lock className="size-4" />
              </AlertIcon>
              <AlertContent>
                <AlertTitle>اعلام شفاهی پیش از شروع</AlertTitle>
                <AlertDescription>
                  <p className="leading-6">{CONSENT_ANNOUNCEMENT}</p>
                  <Label
                    htmlFor="meeting-consent"
                    className="mt-3 flex cursor-pointer items-start gap-2.5 text-xs font-medium"
                  >
                    <Checkbox
                      id="meeting-consent"
                      checked={consent}
                      onCheckedChange={(checked) => setConsent(checked === true)}
                      className="mt-0.5"
                    />
                    <span>{CONSENT_CHECKBOX_LABEL}</span>
                  </Label>
                  <FieldError message={errors.consent} />
                </AlertDescription>
              </AlertContent>
            </Alert>

            {/* TODO (مترونیک new-notes-sheet.tsx): فیلدهای `domain`،
                `priority`، `category`، `employeeRangeId` و انتخابگر
                «Due date» با تقویم و بازه‌ی ساعت. جلسه زمان شروع را از
                لحظه‌ی ساخت می‌گیرد (`startsAt @default(now())`) و
                زمان‌بندی جلسه‌ی آینده هنوز خواسته نشده. */}
          </div>
        </ScrollArea>
      </SheetBody>

      <SheetFooter className="flex-row items-center justify-end gap-2.5">
        {/* TODO (مترونیک): سوئیچ «Create more notes» — ساخت جلسه همیشه به
            صفحه‌ی زنده می‌رود، پس «یکی دیگر بساز» معنا ندارد. */}
        <Button variant="outline" onClick={() => onOpenChange(false)} disabled={submitting}>
          لغو
        </Button>
        <Button onClick={handleSubmit} disabled={submitting}>
          {submitting ? 'در حال ساخت…' : 'ساخت و رفتن به ضبط'}
        </Button>
    </SheetFooter>
    </SheetContent>
  )
}
