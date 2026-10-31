# `bypass` runner profile (card ۵۸)

Implements decision ۲۰ (`PACK.md` «تصمیم‌های سعید ۱۴۰۵/۰۸/۰۹»): هر کاربر پنل روی
**کاربر لینوکس خودش**، با `bypassPermissions`، دسترسی کامل — فقط `owner` (saeed)
کاربرهای دیگر را هم می‌بیند. جزئیات معماری: `DESIGN-PERUSER.md` §۱/§۳.

## چه چیزی را چه گاردی می‌گیرد

`resolveBypassProfile` (`profiles.js`) چهار گارد پیش از `listen()` می‌سنجد، همه با
`fail()` (پیام + exit ≠ 0، نه «شروع و حدس»):

1. `CLAUDE_RUNNER_CWD` تنظیم نشده.
2. مسیرش وجود ندارد (`fs.realpathSync` پرتاب می‌کند).
3. مسیرِ **resolve‌شده** (نه رشته‌ی خام) `/home/saeed` یا زیر آن است.
4. `CLAUDE_RUNNER_EGRESS_GUARDED !== 'yes'`.

پنجمی، مخصوص این کارت: `route-one-instructions.md` غایب/خالی/بزرگ‌تر از سقف.

## چرا مرز uid است نه cwd

`bypass` بی `--restricted` و بی `--tools` می‌رود — یعنی هیچ فهرست ابزاری کوتاه‌تر
از همه‌ی ابزارهای CLI نیست. پس «نباید»ها فهرست مسیر/ابزار نیست؛ فهرست دسترسی‌های
همان uid است (`DESIGN-PERUSER.md` §۳): ۰۷۰۰ بودن خانه‌ها (دارایی پشتش کلید
`~saeed/.ssh/claude_agent_ed25519` = root میزبان Proxmox)، بی sudo/docker، نگهبان
پورت روی ۴۰۳۳/۳۰۱۹/۴۰۳۶، قاعده‌ی `--uid-owner` روی ۴۰۳۰-۴۰۳۲، و egress guard.
گارد ۳ بالا دقیقاً همین مرز را کد می‌کند — روی مسیرِ پس از `realpathSync`، نه رشته‌ی
خام، چون یک symlink داخل یک پوشه‌ی سالم می‌تواند به `/home/saeed` برگردد.

`CLAUDE_RUNNER_EGRESS_GUARDED=yes` کد نیست؛ ادعاست که سرویس جداگانه‌ای
(`dev-egress-guard.service`, card ۳۴) واقعاً روی همین uid می‌چرخد. مرزِ SSRF برای
`WebFetch`/`Bash` همین است، نه فهرست ابزار — `bypass` چنین فهرستی ندارد که آن را
باریک کند.

## بی تأیید انسانی در حلقه

پنل چت رابط تأیید ابزار ندارد (تصمیم ۱۹). پس `bypass` یعنی: هر ابزاری که معمولاً
منتظر تأیید کاربر می‌ماند، یا با `bypassPermissions` بی‌پرسش اجرا می‌شود، یا با
`--permission-prompts none` رد می‌شود (معلق نمی‌ماند). هیچ انسانی وسط هیچ فراخوان
ابزاری نیست — این «امن‌تر از bypass معمولی» نیست، همان bypass است، به‌علاوه‌ی این
که هیچ درخواستی هم گم/معلق نمی‌ماند.

## تله‌ی `CLAUDE.md`

`services/claude-runner/CLAUDE.md` فقط با `cwd` = پوشه‌ی خودِ سرویس بار می‌شود. یک
نمونه‌ی `bypass` با `cwd` = پوشه‌ی کاربرِ ایستگاه (مثلا `/home/tech01/projects`) آن
فایل را هرگز نمی‌بیند. `route-one-instructions.md` همان قاعده را با
`--append-system-prompt` تزریق می‌کند — در Node خوانده می‌شود (نه
`--append-system-prompt-file`) چون مسیر فایل باید برای uid فرزند خواندنی باشد و
بین کلون‌ها فرق می‌کند؛ خواندن در پردازه‌ی خودِ runner (همان uid که `.env` را هم
می‌خواند) این متغیر را حذف می‌کند.
