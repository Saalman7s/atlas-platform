import { NextRequest, NextResponse } from 'next/server'
import { requireTenant } from '@/lib/current-user'
import { listCasesForUser } from '@/lib/case/case-service'
import { caseStatusLabels, caseTypeLabels } from '@/lib/case/labels'
import { db } from '@/lib/db'
import { aiConfigured, streamChat, type ChatMessage } from '@/lib/ai/ollama'
import { actionTextFrom, extractAction } from '@/lib/ai/actions'

export const dynamic = 'force-dynamic'

const fa = (d: Date) =>
  new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Tehran',
  }).format(d)

const MODES: Record<string, string> = {
  chat: 'به پرسش وکیل پاسخ بده.',
  plan:
    'برنامه‌ی کاری امروز و هفته‌ی پیش رو را با ترتیب اولویت بچین: اول جلسات دادگاه با ساعت و شعبه، بعد مهلت‌ها، بعد کارهای آماده‌سازی هر جلسه (مدارک، لایحه، هماهنگی با موکل). فهرست شماره‌دار و کوتاه.',
  note:
    'متن زیر یادداشت گفتاری وکیل پس از جلسه یا ملاقات است. آن را به این قالب دربیاور: «خلاصه‌ی جلسه» (۳ تا ۵ خط)، «تصمیم‌ها»، «اقدامات بعدی» (با مسئول و مهلت پیشنهادی)، «یادآوری‌ها». اگر شماره یا موضوع پرونده‌ای از فهرست پرونده‌ها در متن آمده، آن را مشخص کن.',
}

export async function POST(req: NextRequest) {
  const { user, tenantId } = await requireTenant()
  if (!aiConfigured()) {
    return NextResponse.json({ success: false, error: 'دستیار هوشمند پیکربندی نشده است' }, { status: 503 })
  }

  const body = (await req.json().catch(() => ({}))) as { messages?: ChatMessage[]; mode?: string; chatId?: string }
  const history = (body.messages ?? [])
    .filter((m) => (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
    .slice(-12)
    .map((m) => ({ role: m.role, content: m.content.slice(0, 6000) }))
  if (history.length === 0) {
    return NextResponse.json({ success: false, error: 'پیام خالی است' }, { status: 400 })
  }
  const mode = body.mode && MODES[body.mode] ? body.mode : 'chat'

  // VKL-M11/3: گفت‌وگو را ذخیره کن — ادامه‌ی chatId موجود (اگر به همین عضو تعلق دارد) یا یکی تازه.
  // membershipId نبودن یعنی PlatformAdmin/نقشی بی‌عضویت که اینجا اصلاً نباید برسد (requireTenant رد می‌کرد
  // اگر tenantId هم نداشت)، ولی هر دو مسیر ممکنند — صریح رد می‌کنیم تا یک گفت‌وگوی بی‌صاحب ساخته نشود.
  if (!user.membershipId) {
    return NextResponse.json({ success: false, error: 'عضویت یافت نشد' }, { status: 400 })
  }
  let chat = body.chatId
    ? await db.assistantChat.findFirst({ where: { id: body.chatId, tenantId, membershipId: user.membershipId } })
    : null
  if (body.chatId && !chat) {
    return NextResponse.json({ success: false, error: 'گفت‌وگو یافت نشد' }, { status: 404 })
  }
  chat ??= await db.assistantChat.create({ data: { tenantId, membershipId: user.membershipId } })
  const chatId = chat.id

  // زمینه: پرونده‌های قابل‌دید همین کاربر + جلسات دادگاه دو هفته‌ی آینده
  const cases = await listCasesForUser(user, tenantId, {})
  // دستور ساخت اقدام («۲۸ آبان کارشناسی فلان را ثبت کن») ⇒ پیشنهاد ساختاریافته برای تأیید کاربر
  const lastUser = history[history.length - 1]

  // پیام کاربر را همین‌جا ذخیره کن — پیش از هر تغییری که مسیر «mode !== chat» روی
  // محتوایش می‌دهد (پایین‌تر) و پیش از شاخه‌ی proposal، تا هر دو مسیر آن را ببینند.
  // عنوان گفت‌وگو فقط بار اول (اولین پیام) از همین متن پر می‌شود.
  await db.assistantMessage.create({ data: { chatId, role: 'USER', content: lastUser.content } })
  await db.assistantChat.update({
    where: { id: chatId },
    data: chat.title ? { updatedAt: new Date() } : { title: lastUser.content.trim().slice(0, 60) || null, updatedAt: new Date() },
  })

  const actionText = mode === 'chat' && lastUser.role === 'user' ? actionTextFrom(history) : null
  if (actionText) {
    try {
      const proposal = await extractAction(actionText, cases)
      if (proposal) {
        const content = `پیشنهاد ثبت: ${proposal.title}، ${proposal.dateLabel}${proposal.caseLabel ? `، پرونده ${proposal.caseLabel}` : ''}`
        await db.assistantMessage.create({ data: { chatId, role: 'ASSISTANT', content, proposal } })
        return NextResponse.json({ success: true, kind: 'proposal', proposal, content, chatId })
      }
    } catch (e) {
      console.error('assistant action extract error:', e)
    }
  }

  const now = new Date()
  const until = new Date(now.getTime() + 14 * 86400_000)
  const startOfDay = new Date(now)
  startOfDay.setHours(0, 0, 0, 0)
  const sessions = await db.courtSession.findMany({
    where: { tenantId, caseId: { in: cases.map((c) => c.id) }, sessionAt: { gte: startOfDay, lte: until } },
    orderBy: { sessionAt: 'asc' },
    take: 25,
    include: { case: { select: { caseNumber: true, subject: true, branch: true, court: true, client: { select: { fullName: true } } } } },
  })

  const active = cases.filter((c) => !c.status.startsWith('CLOSED') && c.status !== 'ARCHIVED').slice(0, 30)
  const caseLines = active
    .map(
      (c) =>
        `- ${c.caseNumber} | ${c.subject} | ${caseTypeLabels[c.caseType] ?? c.caseType} | ${caseStatusLabels[c.status] ?? c.status}` +
        `${c.client ? ` | موکل: ${c.client.fullName}` : ''}${c.opposingParty ? ` | طرف مقابل: ${c.opposingParty}` : ''}` +
        `${c.court || c.branch ? ` | ${[c.court, c.branch].filter(Boolean).join(' ')}` : ''}` +
        `${c.nextSessionAt ? ` | جلسه‌ی بعد: ${fa(c.nextSessionAt)}` : ''}`,
    )
    .join('\n')
  const sessionLines = sessions
    .map(
      (s) =>
        `- ${fa(s.sessionAt)} | پرونده ${s.case.caseNumber} (${s.case.subject})` +
        `${s.case.client ? ` | موکل: ${s.case.client.fullName}` : ''}${s.location ? ` | محل: ${s.location}` : ''}${s.note ? ` | یادداشت: ${s.note}` : ''}`,
    )
    .join('\n')

  const system = [
    'تو «دستیار هوشمند وکالت‌خانه» هستی؛ دستیار حقوقی یک دفتر وکالت در ایران. همیشه به فارسی روان و رسمی پاسخ بده، کوتاه و کاربردی، با فهرست و تیتر markdown در صورت نیاز. پاسخ را با امضا، نام یا عنوان شغلی تمام نکن.',
    'به قوانین جمهوری اسلامی ایران (آیین دادرسی مدنی، قانون مدنی، آیین دادرسی کیفری، قانون کار) استناد کن. اگر از عدد ماده یا مهلت مطمئن نیستی، صریح بگو «نیاز به بررسی متن قانون دارد» و چیزی نساز.',
    'چند مهلت مهم: تجدیدنظرخواهی از رأی حضوری دادگاه بدوی برای اشخاص مقیم ایران ۲۰ روز و مقیم خارج ۲ ماه از ابلاغ؛ واخواهی از رأی غیابی ۲۰ روز (خارج: ۲ ماه)؛ فرجام‌خواهی ۲۰ روز (خارج: ۲ ماه).',
    `نام کاربر: ${user.name ?? 'وکیل'}. اکنون: ${fa(now)}.`,
    '',
    `پرونده‌های جاری دفتر (${active.length} از ${cases.length}):`,
    caseLines || '(پرونده‌ای ثبت نشده)',
    '',
    'جلسات دادگاه دو هفته‌ی آینده:',
    sessionLines || '(جلسه‌ای ثبت نشده)',
    '',
    'وقتی درباره‌ی پرونده‌ها و جلسات دفتر می‌پرسند، فقط از فهرست بالا استفاده کن و پرونده یا جلسه‌ی ساختگی نساز. پرسش‌های عمومی حقوقی را با دانش حقوقی خودت کامل پاسخ بده و هرگز از پاسخ‌دادن سر باز نزن.',
  ].join('\n')

  try {
    // مدل‌های کوچک دستور را در پیام کاربر بهتر رعایت می‌کنند تا در system
    const last = history[history.length - 1]
    if (last.role === 'user' && mode !== 'chat') last.content = `${MODES[mode]}\n\n«${last.content}»`
    const stream = await streamChat([{ role: 'system', content: system }, ...history])

    // پاسخ را همین‌طور که به کلاینت می‌رود جمع کن تا پس از پایان استریم به‌عنوان
    // پیام دستیار ذخیره شود — کلاینت چیزی جز متن خام نمی‌بیند، ذخیره‌سازی موازی و بی‌اثر روی آن است.
    let acc = ''
    const decoder = new TextDecoder()
    const tee = new TransformStream<Uint8Array, Uint8Array>({
      transform(chunk, controller) {
        acc += decoder.decode(chunk, { stream: true })
        controller.enqueue(chunk)
      },
      async flush() {
        if (!acc.trim()) return
        try {
          await db.assistantMessage.create({ data: { chatId, role: 'ASSISTANT', content: acc } })
        } catch (e) {
          console.error('assistant message persist error:', e)
        }
      },
    })

    return new Response(stream.pipeThrough(tee), {
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Cache-Control': 'no-store',
        'X-Accel-Buffering': 'no',
        'X-Chat-Id': chatId,
      },
    })
  } catch (e) {
    console.error('assistant chat error:', e)
    return NextResponse.json({ success: false, error: 'سرویس هوش مصنوعی در دسترس نیست؛ لحظه‌ای بعد دوباره امتحان کنید' }, { status: 502 })
  }
}
