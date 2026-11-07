// Every Persian string this page shows, in one place.
//
// ⚠️ This card owns no i18n file: `apps/smart-org/i18n/**` belongs to the
// landing pack's card ۶ and the app has no namespace split yet (only
// `i18n/messages/{fa,en}.json`). So the strings live here, under this
// card's own path. Folding them into a `chat` namespace is a follow-up —
// the shape below (a flat object + one mapper per code family) is already
// what a `chat.*` namespace would look like, so the move is mechanical.
import type { ChatApiErrorCode } from '@/lib/ai/errors'

export const chatStrings = {
  pageTitle: 'گفتگو',
  pageDescription: 'گفتگو با دستیار هوشمند سازمان',

  // چ‌ت۲ — a permanent, always-visible line (not a tooltip, not a settings
  // page). Must be read BEFORE typing, so it sits above the panes.
  visibilityTitle: 'این گفتگو خصوصی نیست',
  visibilityBody:
    'محتوای این گفتگو برای خودِ شما و برای مدیر محیط کاری قابل خواندن است. چیزی که نمی‌خواهید مدیر محیط کاری ببیند، این‌جا ننویسید.',

  conversations: 'گفتگوها',
  newConversation: 'گفتگوی تازه',
  newConversationPending: 'در حال ساخت…',
  noConversations: 'هنوز گفتگویی ندارید.',
  noConversationsHint: 'با «گفتگوی تازه» شروع کنید.',
  untitledConversation: 'گفتگوی بی‌عنوان',
  loadingConversations: 'در حال خواندن گفتگوها…',
  backToList: 'بازگشت به فهرست',

  // کارت SMO-M31/11c — کارت فهرست تسک‌ها (`task-list-card.tsx`)
  taskListTitle: 'تسک‌ها',
  taskListEmpty: 'هنوز تسکی ثبت نشده.',
  taskListLoading: 'در حال خواندن تسک‌ها…',
  taskListDoneSuffix: 'انجام‌شده',
  taskListUntitled: 'بی‌عنوان',

  chooseStation: 'گفتگو با کدام ایستگاه؟',
  chooseStationHint: 'ایستگاه پس از ساختِ گفتگو قابل تغییر نیست.',
  // Card ۲۶ — the Ollama group inside the same picker. Same "locked after
  // creation" rule as a station: switching model means a new گفتگو، نه
  // تغییر همین یکی.
  chooseOllamaModel: 'یا بدون ایستگاه — با مدل محلی:',
  cancel: 'لغو',

  // تصمیم سعید ۱۴۰۵/۰۸/۱۴: محوریت سشن — نه گفتگو
  emptyThreadTitle: 'مدیری انتخاب نشده است',
  emptyThreadBody: 'از فهرست مدیرهای هوشمند در سایدبار، یک مدیر را انتخاب کنید.',
  emptyMessagesTitle: 'اولین پیام را بنویسید',
  emptyMessagesBody: 'پاسخ، همان‌طور که نوشته می‌شود، همین‌جا نشان داده می‌شود.',
  loadingMessages: 'در حال خواندن پیام‌ها…',

  composerPlaceholder: 'پیام خود را بنویسید…',
  /** Shown as the composer placeholder when the session is in a blocked/waiting
   *  state (ordinary "waiting for a user message" — no open question card).
   *  Replaces the banner that was previously shown above the timeline. */
  composerStatusPlaceholder: 'منتظر پیام شما…',
  /** Shown below the input row on desktop only (hidden on touch devices). */
  composerHintDesktop: 'Ctrl+Enter برای ارسال',
  send: 'ارسال',
  sending: 'در حال ارسال…',
  // SMO-M36/D2: the send button doubles as stop while the session works
  stopWork: 'توقف کار',
  stoppingWork: 'در حال توقف…',
  writing: 'در حال نوشتن…',
  stop: 'توقف',
  readOnlyNotice:
    'این گفتگو را به‌عنوان مدیر محیط کاری می‌بینید؛ فقط خواندنی است و نمی‌توانید در آن پیام بفرستید.',
  resendIsANewCharge:
    'ارسال دوباره، یک پیامِ تازه و یک هزینه‌ی تازه است — پیام را خودتان دوباره بنویسید و بفرستید.',

  you: 'شما',
  assistant: 'دستیار',
  toolLine: 'ابزار',
  showToolDetails: 'نمایش جزئیات',
  hideToolDetails: 'بستن جزئیات',
  failedMessage: 'این پاسخ کامل نشد.',
  unfinishedMessage: 'این پاسخ نیمه‌کاره ماند (ارتباط قطع شد).',
  copyCode: 'کپی کد',
  copied: 'کپی شد',
  // SMO-M36/A — Metronic AI Chat bubble action bar (chat-message.tsx).
  copyMessage: 'کپی پیام',
  copyFailed: 'کپی نشد',
  tokens: 'توکن',
  // Card 42 (row 3 — station display in chat bubble) — small muted badge
  // below the assistant reply, shows the station that actually answered.
  stationLabel: 'ایستگاه',

  // Card ۵۰ — console bridge UI
  attachSession: 'اتصال به سشن',
  detachSession: 'جداکردن',
  consoleNoGatewayCharge: 'پاسخ از سشن کنسول — مصرف درگاه ندارد',
  wakingSession: 'در حال بیدارکردن سشن…',
  sessionWoke: 'سشن بیدار شد',
  attachDialogTitle: 'انتخاب سشن کنسول',
  attachDialogDescription: 'سشنی انتخاب کنید که این گفتگو به آن متصل شود. پیام‌های بعدی مستقیم به آن سشن می‌روند.',
  attachDialogSearch: 'جستجوی سشن…',
  attachDialogNoSessions: 'سشنی در دسترس نیست.',
  attachDialogAttach: 'اتصال',
  attachDialogDetaching: 'در حال جداکردن…',
  attachDialogAttaching: 'در حال اتصال…',
  attachDialogClose: 'بستن',
  attachedBadge: 'سشن',
  detachFailed: 'جداکردن سشن با مشکل مواجه شد. دوباره تلاش کنید.',
  attachFailed: 'اتصال به سشن با مشکل مواجه شد. دوباره تلاش کنید.',

  // Card ۲۰ — voice input
  voiceMicTitle: 'ضبط صدا',
  /** Shown as a toast when the transcript text is empty. */
  voiceEmpty: 'متنی تشخیص داده نشد.',
  /** Generic voice error — shown when the server returns no Persian message. */
  voiceError: 'رونویسی با مشکل مواجه شد. دوباره امتحان کنید.',
  /** When the user denies mic permission. */
  voicePermissionDenied: 'دسترسی به میکروفون رد شد.',
  /**
   * Privacy retention note shown while recording.
   * `{retentionDays}` is replaced at runtime by the server's value.
   * چ‌ت۲: unwritten retention is worse than none.
   */
  voiceRetentionNote:
    'صدا برای مقایسه‌ی کیفیت رونویسی {retentionDays} روز نگه داشته و بعد خودکار پاک می‌شود.',
  /** Shown as a one-line hint on the file-input fallback button (insecure context). */
  voiceInsecureHint:
    'مرورگر در این آدرس به میکروفون دسترسی نمی‌دهد؛ یک فایل صوتی آپلود کنید.',

  // Card SMO-M35/C — activity status line labels
  activityTools: 'در حال اجرای دستورات…',
  activityThinking: 'در حال بررسی…',

  // Card SMO-M34/C — delivery tick state labels and tooltips
  tickSending: 'در حال ارسال…',
  tickQueued: 'در صف',
  tickQueuedTooltip: 'پیام در صف سشن است؛ هنوز تحویل داده نشده.',
  tickErrorTooltip: 'پیام تحویل داده نشد؛ دوباره بفرستید.',

  // Card SMO-M29/4 — file attachment in session chat composer
  attachFiles: 'پیوست فایل',
  removeAttachment: 'حذف پیوست',
  uploading: 'در حال آپلود…',
  uploadError: 'آپلود فایل با مشکل مواجه شد. لطفاً دوباره امتحان کنید.',
  uploadFileTooLarge: 'حجم فایل از ۵۰ مگابایت بیشتر است.',
  attachedFilesLabel: 'فایل‌های پیوست‌شده',

  // Card SMO-M29/6B — AskUserQuestion card
  questionCardSubmit: 'ارسال پاسخ',
  questionCardCancel: 'رد کردن',
  questionCardSubmitting: 'در حال ارسال…',
  questionCardChanged: 'پرسش تغییر کرد — لطفاً دوباره انتخاب کنید.',
  questionCardError: 'ارسال پاسخ با مشکل مواجه شد. دوباره امتحان کنید.',
  questionCardUnlockRequired: 'برای ارسال پاسخ، تأیید دومرحله‌ای لازم است.',
  questionCardNoAnswer: 'لطفاً حداقل یک گزینه را انتخاب کنید.',
  questionStepOf: (current: number, total: number) => `پرسش ${toPersianDigits(current)} از ${toPersianDigits(total)}`,
  // SMO-M33/11 — step navigation button labels
  questionCardNext: 'بعدی',
  questionCardPrev: 'قبلی',

  // SMO-M33/3 item 3 — distinct Persian text per upstream 409 reason
  // (`services/session-console/server.js`'s own `error` codes), instead of
  // one generic "پرسش تغییر کرد" for everything. `questionAnswerErrorFor`
  // is the single place that maps a code to its sentence; unknown codes
  // fall back to `questionCardChanged` (never a raw English code on screen).
  questionCardShapeUnknown: 'نوع این پرسش هنوز شناسایی نشده — چند لحظه صبر کنید و دوباره تلاش کنید.',
  questionCardAnswerInProgress: 'پاسخ قبلی هنوز در حال ارسال است — چند لحظه صبر کنید.',
  // SMO-M33/3 item 2 — shown under the radio fallback when the server
  // could not resolve single/multi-select for this question yet (never
  // silently rendered as checkboxes).
  questionCardShapeUnknownNote: 'نوع این پرسش هنوز مشخص نیست؛ فعلاً به‌صورت تک‌گزینه‌ای نشان داده می‌شود.',

  // Card SMO-M31/10c — "دیگر" free-text option
  questionCardOtherOption: 'دیگر…',
  questionCardOtherPlaceholder: 'متن خود را بنویسید…',

  // SMO-M35/I: transcript system-event labels (kind → Persian)
  eventHookWarning: 'هشدار سیستم',
  eventQa: 'پرسش و پاسخ',
  eventMessageOut: 'پیام به',
  eventAgentSpawned: 'دستیار ساخته شد',
  eventSlashCommand: 'دستور',
  eventAwaySummary: 'خلاصه‌ی وقتی نبودید',
  eventCompactSummary: 'خلاصه‌ی فشرده‌سازی گفتگو',
  eventInterrupted: 'قطع شد',
  eventQaQuestion: 'سؤال',
  eventQaAnswer: 'جواب شما',
} as const

/**
 * The gateway's and the app's error codes as Persian sentences. A status
 * code never reaches the screen (card's 🔴 rule for ۴۰۲/۴۰۳), and no code
 * here offers a silent "retry" — resending is a new message and a new
 * charge (`PACK.md` «Outcome of card ۹»).
 */
const errorMessages: Record<ChatApiErrorCode, string> = {
  no_workspace: 'حساب شما به هیچ محیط کاری وصل نیست، پس گفتگو ممکن نیست. با مدیر سازمان تماس بگیرید.',
  bad_request: 'پیام فرستاده‌شده معتبر نبود. متن را بازبینی کنید و دوباره بفرستید.',
  not_found: 'این گفتگو پیدا نشد یا برای شما قابل دیدن نیست.',
  read_only: 'شما اجازه‌ی فرستادن پیام در این گفتگو را ندارید؛ فقط می‌توانید آن را بخوانید.',
  ai_not_configured: 'دستیار هوشمند برای این محیط کاری هنوز راه‌اندازی نشده است. با مدیر سازمان تماس بگیرید.',
  quota_exceeded: 'سقف اعتبار این محیط کاری تمام شده است. تا شارژ دوباره، پاسخ تازه‌ای گرفته نمی‌شود.',
  route_not_allowed: 'این مسیرِ مدل برای حساب شما مجاز نیست. اگر لازمش دارید، از مدیر سازمان بخواهید.',
  route_concurrency_limit: 'Claude Code مشغول است، کمی بعد دوباره بفرستید.',
  provider_error: 'سرویس مدل پاسخ درستی نداد. کمی بعد دوباره بفرستید.',
  gateway_unauthorized: 'اتصال این محیط کاری به درگاه هوش مصنوعی پذیرفته نشد. با مدیر سازمان تماس بگیرید.',
  // Card ۲۱ — generic fallback only, used when the call site has no station
  // label to interpolate (see `chatErrorMessage`'s dedicated branch below,
  // which is what actually fires for this code on every real call site).
  station_quota_exhausted: 'سقف مصرف حساب این ایستگاه پر شده است. ایستگاه دیگری را امتحان کنید.',
}

/**
 * Card ۵۰: console-session-specific error codes that arrive from the
 * `handleConsoleBridgeSend` path. Never in `ChatApiErrorCode` (that union is
 * gateway-only); handled here as unknown-code fallthrough + a dedicated branch.
 *
 * `console_rate_limited` — POST /message hit the session-console rate limit.
 * `insufficient_memory` — wake was rejected; `availableMb`/`requiredMb` come
 *   via `context` (see `chatErrorMessage`'s `consoleBridge` context extension).
 * `session_running` — session is already processing; retry later.
 * `missing_respawn_flags` — session needs manual restart from the console page.
 * `wake_failed` / `console_message_failed` — generic fallbacks.
 */
export function consoleBridgeErrorMessage(
  code: string,
  context?: { availableMb?: number | null; requiredMb?: number | null },
): string | null {
  if (code === 'console_rate_limited')
    return 'محدودیت نرخ ارسال کنسول: کمی صبر کنید و دوباره بفرستید.'
  if (code === 'insufficient_memory') {
    const avail = context?.availableMb != null ? toPersianDigits(String(context.availableMb)) : '؟'
    const req = context?.requiredMb != null ? toPersianDigits(String(context.requiredMb)) : '؟'
    return `حافظه‌ی کافی برای بیدارکردن سشن نیست (موجود: ${avail} مگابایت، لازم: ${req} مگابایت).`
  }
  if (code === 'session_running')
    return 'سشن در حال اجرا است؛ صبر کنید تا تمام شود و دوباره بفرستید.'
  if (code === 'missing_respawn_flags')
    return 'سشن برای بیدار شدن نیاز به راه‌اندازی مجدد دارد؛ آن را از صفحه‌ی کنسول راه‌اندازی کنید.'
  return null
}

/**
 * SMO-M33/3 item 3: `POST .../answer`'s own `error` codes
 * (`services/session-console/server.js`'s `handleAnswer`), as distinct
 * Persian sentences instead of one generic "پرسش تغییر کرد" for every
 * upstream 409/`ok:false`. An unrecognised code (a future server-side
 * addition this page hasn't learned yet) falls back to `questionCardChanged`
 * — never a raw English code reaching the screen.
 */
export function questionAnswerErrorFor(code: string | null | undefined): string {
  if (code === 'question_shape_unknown') return chatStrings.questionCardShapeUnknown
  if (code === 'answer_in_progress') return chatStrings.questionCardAnswerInProgress
  return chatStrings.questionCardChanged
}

/**
 * `value` must already be plain 24-hour `HH:MM` ASCII (the gateway's own
 * normalised form — see `claude-runner`'s `stream-json.ts`); anything else
 * is treated as "not parseable", per card ۲۱'s own explicit fallback rule,
 * rather than guessed at or shown as-is.
 */
function parseResetTime24h(value?: string | null): string | null {
  if (!value) return null
  const match = /^([01]?\d|2[0-3]):([0-5]\d)$/.exec(value.trim())
  if (!match) return null
  return `${match[1].padStart(2, '0')}:${match[2]}`
}

/**
 * Card ۳۶ — `all_stations_exhausted`'s `message` is the gateway's own
 * `Date.toISOString()` (`AllStationsExhaustedException`/the mid-stream SSE
 * error both carry it this way — see `chat.service.ts`'s `runPoolChain`),
 * never the `HH:MM` text `station_quota_exhausted` carries above (that one
 * came straight from the CLI's own stderr line; this one is a real `Date`
 * the gateway computed). Rendered in `Asia/Tehran`, same timezone every
 * other on-screen time on this page uses. `null` for anything unparseable
 * (including the gateway's own documented `''` for "no known reset time at
 * all") — never shown as a raw ISO string.
 */
function formatStationFreeAt(value?: string | null): string | null {
  if (!value) return null
  const d = new Date(value)
  if (isNaN(d.getTime())) return null
  return d.toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Tehran' })
}

/**
 * `code` is whatever the API or an in-band SSE `error` event carried — it
 * may be unknown (a newer gateway, a route this build has never seen), so
 * this never returns an English code or an empty string. `fallback` is the
 * server's own `message`, used only when it is Persian-looking; otherwise a
 * generic Persian sentence, because an English payload on screen is the
 * failure this rule exists to prevent.
 *
 * Card ۲۱: `station_quota_exhausted` is the one code that needs MORE than a
 * static table lookup — the card's own sentence names the station AND, if
 * parseable, a reset time, neither of which is a fixed string. `context`
 * carries the station's PERSIAN LABEL (not the bare id) from the one place
 * that already knows it client-side (the conversation's own station never
 * changes after creation — card ۱۸); `fallback` here is the gateway's
 * `HH:MM` text, parsed above and rendered in Persian digits
 * (`toPersianDigits`, already used for every other on-screen number on this
 * page). Falls back to the generic table entry when no station was passed.
 */
export function chatErrorMessage(
  code: string | null | undefined,
  fallback?: string | null,
  context?: { station?: string | null; availableMb?: number | null; requiredMb?: number | null },
): string {
  // Card ۵۰: console-bridge codes take precedence over the generic table.
  if (code) {
    const consoleLine = consoleBridgeErrorMessage(code, context)
    if (consoleLine) return consoleLine
  }
  if (code === 'station_quota_exhausted' && context?.station) {
    const resetTime = parseResetTime24h(fallback)
    if (resetTime) {
      return `سقف مصرف حساب ${context.station} پر شده است؛ حدود ساعت ${toPersianDigits(resetTime)} باز می‌شود.`
    }
    return `سقف مصرف حساب ${context.station} پر شده است. ایستگاه دیگری را امتحان کنید.`
  }
  // Card ۳۶ 🔴 — every pool station exhausted at once, never "a generic
  // error" (کارت ۲۱'s own lesson, repeated for the pool case): a clear
  // Persian sentence naming the nearest free-up time when the gateway gave
  // one, never the raw ISO string and never silent as to WHY nothing came
  // back.
  if (code === 'all_stations_exhausted') {
    const freeAt = formatStationFreeAt(fallback)
    return freeAt
      ? `همه‌ی ایستگاه‌ها تا ساعت ${toPersianDigits(freeAt)} مشغول‌اند. کمی بعد دوباره بفرستید.`
      : 'همه‌ی ایستگاه‌ها مشغول‌اند. کمی بعد دوباره بفرستید.'
  }
  if (code && code in errorMessages) return errorMessages[code as ChatApiErrorCode]
  if (fallback && /[؀-ۿ]/.test(fallback)) return fallback
  return 'پاسخ گرفته نشد. کمی بعد دوباره بفرستید.'
}

const PERSIAN_DIGITS = '۰۱۲۳۴۵۶۷۸۹'

/** Digits on badges/counters, same mapping `apps/vakil-yar` uses. */
export function toPersianDigits(value: string | number): string {
  return String(value).replace(/\d/g, (d) => PERSIAN_DIGITS[Number(d)])
}
