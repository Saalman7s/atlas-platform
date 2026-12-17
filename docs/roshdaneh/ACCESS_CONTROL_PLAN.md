# طرح کنترل دسترسی پویا، نقش‌ها و مجوزهای رشدانه+

> وضعیت: **طرح معماری و آمادهٔ تأیید پیش از پیاده‌سازی** — ۲۷ آذر ۱۴۰۵ (۲۰۲۶-۱۲-۱۷).
> دامنه: اپ `apps/roshdaneh`، دیتابیس `bonyad-roshd`، هویت اجتماعی رشدانه و همهٔ ماژول‌های متصل.
>
> این سند بر پایهٔ بررسی `AGENTS.md`، `docs/ENGINEERING_PROGRESS.md`،
> `FILE_STORAGE_PLAN.md`، `FRONTEND_AGENT_TEMPLATE_PLAN.md`، `MESSAGING_PLAN.md` و
> `registration/CARD_TO_CARD_PAYMENT_PLAN.md` و ممیزی کد فعلی نوشته شده است. پیاده‌سازی،
> migration و تغییر زیرساخت تا تأیید نهایی این سند آغاز نمی‌شود.

## ۱. خلاصهٔ اجرایی

رشدانه+ یک هستهٔ کنترل دسترسی دامنه‌دار دارد که باید به قرارداد واحد همهٔ ماژول‌ها تبدیل شود.
مدل هدف **RBAC دامنه‌دار با ویژگی‌های ABAC** است. Role مجموعه‌ای از Ruleهای عملیاتی است،
Assignment آن را به کاربر و scope سازمانی متصل می‌کند، و تصمیم نهایی با ویژگی‌های کاربر،
منبع، رابطهٔ سازمانی، زمان، وضعیت احراز و وضعیت فعال منبع گرفته می‌شود.

عنوان سازمانی (`Position`) فقط برچسب سازمانی است و به‌تنهایی دسترسی نمی‌دهد. کاربر می‌تواند
چند نقش در چند سازمان داشته باشد. هر مجوز مدیریتی تاریخ انقضای اجباری دارد. تفویض فقط برای
Ruleهای `delegable`، در همان scope و با انقضای محدود منبع مجاز است. `DENY` صریح بر هر
`ALLOW` مقدم است.

Super Admin به یک سازمان یا مجموعهٔ مشخص تخصیص می‌یابد و اختیار سراسری خودکار ندارد. پنل
مرکزی او فقط سازمان‌های تخصیص‌یافته را نمایش می‌دهد. همهٔ عملیات مدیریتی به احراز سطح ۲
نیاز دارند. دسترسی مالی با resource و field-level projection محدود می‌شود. Inspector می‌تواند
منابع مجاز را مشاهده کند و با مجوز جداگانه اصلاح و یادداشت ثبت کند.

هیچ عدد حداقلی برای Super Admin اعمال نمی‌شود، مطابق تصمیم محصول. با این حال، تنزل، حذف یا
غیرفعال‌سازی حساب Super Admin نیازمند تأیید صریح، هشدار قفل‌شدن، ممیزی کامل و مسیر recovery
خارج از UI است.

## ۲. اهداف و دامنه

### ۲.۱ اهداف

- یک منبع حقیقت برای تصمیم مجوز در API، server action، job، فایل و UI.
- حذف وابستگی به عنوان‌های hardcoded مانند «مدیر باشگاه» یا «مربی».
- پشتیبانی از scope سازمان، باشگاه، زیرگروه، گروه، رویداد، فهرست حضور، منبع و کاربر.
- حفظ جداسازی دادهٔ سازمان‌ها و جلوگیری از دسترسی افقی و عمودی.
- افزودن ماژول آینده با ثبت adapter و کاتالوگ versioned، بدون بازطراحی هسته.
- لغو سریع مجوز و بی‌اعتبارسازی کش نشست در همهٔ instanceها.
- نمایش داشبورد و navigation بر اساس مجوز مؤثر، بدون جایگزین‌کردن کنترل سرور با UI.
- ممیزی قابل جست‌وجوی grant، change، revoke، deny، delegation و عملیات حساس.

### ۲.۲ دامنهٔ این طرح

در دامنه، قرارداد مشترک مجوز، مدل داده، APIها، middleware/service، داشبوردها، navigation،
کاتالوگ ماژول‌ها، امنیت، migration، تست و rollback است.

پیاده‌سازی ماژول جدید، تغییر رفتار تجاری پرداخت، بازطراحی کامل UI و migration تخریبی خارج از
این مرحله است و فقط پس از تصویب فازهای این سند انجام می‌شود.

## ۳. ارزیابی پیاده‌سازی فعلی

### ۳.۱ دارایی‌های قابل استفاده

| ناحیه | وضعیت مشاهده‌شده | تصمیم معماری |
|---|---|---|
| هویت | NextAuth، پل هویت اجتماعی/بنیاد و نشست دارای `organizationId` | حفظ؛ organization context از سرور معتبر شود |
| نقش legacy | `Role` در `User` و `OrganizationMembership` شامل `SUPER_ADMIN`، `ADMIN`، `OPERATOR`، `PERSONNEL` | فقط سازگاری و bootstrap؛ منبع آیندهٔ مجوز عملیاتی نیست |
| نقش پویا | `GovernanceRole` و `GovernanceRule` | منبع اصلی role/rule |
| عنوان سازمانی | `GovernancePosition` | فقط metadata سازمانی |
| تخصیص | `GovernanceAssignment` با user، سازمان، باشگاه، subdivision، زمان، انقضا، revoke و delegation | حفظ و تکمیل adapterها |
| تصمیم مجوز | `lib/governance/policy.ts` با allow/deny و scope path | حفظ semantics و version قرارداد |
| احراز قوی | Level 2، بازاحراز رمز، `GovernanceReauthBudget` | برای تمام عملیات مدیریتی اجباری |
| ممیزی | `GovernanceAudit` و helperهای foundation | گسترش action catalog و حفظ دادهٔ بدون حذف |
| لغو آخرین مدیر | `requireAlternateAdministrator` برای مدیر سازمان | برای Super Admin هشدار و recovery اضافه شود، بدون حداقل عددی |
| refresh دسترسی | `access-events`، `accessVersion` و SSE | پشت یک epoch مشترک DB/Redis قرار گیرد |
| ناوبری | menu دارای `roles`، `modules` و `permissions` و API navigation | role/module hardcode به capability catalog منتقل شود |
| نگهبان | `GuardianLink` با capabilityهای مشخص | adapter ABAC جدا، بدون تبدیل به role عمومی |
| فایل خصوصی | `StoredFile` و endpointهای دامنه‌ای با scope زنده | تمام resourceهای فایل از policy مشترک استفاده کنند |

### ۳.۲ شکاف‌ها و ریسک‌های فعلی

- همهٔ APIهای موجود هنوز به یک permission catalog واحد متصل نیستند.
- برخی منوها بر `roles` و `modules` legacy تکیه دارند و با assignmentهای چندگانه هم‌راستا نیستند.
- منابع جدید ممکن است بدون adapter سروری ثبت شوند و در نتیجه فقط UI پنهان شود.
- نسخهٔ دسترسی فعلی برای چند instance نیازمند منبع مشترک است.
- field-level masking برای مالی و دادهٔ حساس قرارداد واحد ندارد.
- گزارش کامل مجوز مؤثر و preview در پنل Super Admin باید ساخته شود.
- Inspector در مدل هدف به اصلاح محدود نیاز دارد و باید عملیات مجازش صریح باشد.
- حذف Super Admin بدون حداقل عدد باید با تأیید و recovery امن کنترل شود.

## ۴. اصول الزام‌آور

1. **رد پیش‌فرض:** نبود Rule معتبر، نبود scope معتبر، انقضای assignment، revoke یا خطای PDP نتیجهٔ رد است.
2. **کنترل سمت سرور:** هر request، server action، job، فایل و export باید تصمیم زندهٔ سرور داشته باشد.
3. **کمترین اختیار:** عنوان و عضویت به‌تنهایی مجوز عملیاتی ایجاد نمی‌کنند.
4. **جداسازی سازمانی:** همهٔ queryهای tenant-owned باید `organizationId` معتبر و policy filter داشته باشند.
5. **انکار مقدم:** `DENY` صریح در هر scope معتبر بر `ALLOW` مقدم است.
6. **تفویض محدود:** تفویض از منبع، scope و بازهٔ زمانی فراتر نمی‌رود و زنجیرهٔ نامعتبر رد می‌شود.
7. **احراز قوی:** هر عملیات مدیریتی به Level 2 و بازاحراز کوتاه‌مدت نیاز دارد.
8. **ممیزی تغییرناپذیر:** رویدادهای grant/change/revoke/deny/delegate و عملیات حساس ثبت و نگه‌داری می‌شوند.
9. **حریم داده:** تصمیم دسترسی به resource با projection فیلدی همراه است.
10. **UI فقط راهنماست:** نبود آیتم navigation هرگز جایگزین authorization نیست.
11. **سازگاری:** مسیرها و نقش‌های legacy تا زمان مهاجرت کامل کار می‌کنند، اما مسیر تازه نباید به آن‌ها وابسته شود.
12. **افزودن ماژول با قرارداد:** resource ناشناخته تا زمان ثبت adapter و تست‌هایش رد می‌شود.

## ۵. سلسله‌مراتب کاربران و سازمان‌ها

### ۵.۱ کاربر عادی

کاربر عادی به پروفایل خود، Explore، پیام‌رسانی مجاز، مطالعه، رشد فردی، چالش‌ها، ثبت‌نام و
رویدادها، فعالیت‌های باشگاه، دستاوردها و دیگر قابلیت‌هایی که resource policy اجازه می‌دهد دسترسی دارد.
دسترسی به دادهٔ مدیریتی، مالی، نظارتی، محرمانه و کاربران دیگر فقط با Rule و scope صریح ممکن است.

### ۵.۲ Super Admin تخصیص‌یافته

Super Admin سطح پلتفرم است، اما برای این محصول فقط سازمان‌های تخصیص‌یافتهٔ خود را مدیریت می‌کند.
assignment سازمانی مشخص می‌کند کدام سازمان‌ها، باشگاه‌ها یا منابع در پنل او قابل مشاهده و اداره‌اند.
عنوان Super Admin به‌تنهایی bypass سراسری ایجاد نمی‌کند. عملیات او نیز Level 2 و re-auth می‌خواهد.

### ۵.۳ مدیران میانی

نام‌هایی مانند مدیر باشگاه، مربی، بازرس، مدیر ثبت‌نام، مدیر مالی، مدیر محتوا، مدیر آموزشی،
moderator پیام، مدیر رویداد و مدیر منطقه فقط Position یا نام Role پیشنهادی هستند. Super Admin
می‌تواند Position و Role سفارشی بسازد، اما فقط Rule و scope اختیار را تعیین می‌کند.

### ۵.۴ والد و کودک

رابطهٔ والد/فرزند از `GuardianLink` تأییدشده و capabilityهای آن می‌آید. والد مدیر عمومی نیست و
فقط دادهٔ کودک مجاز در همان رابطه را می‌بیند. لغو یا انقضای link باید فوراً اعلان و دسترسی صف‌شده را
بی‌اعتبار کند.

## ۶. معماری نقش و مجوز

### ۶.۱ اجزای تصمیم

```text
Subject + organization context + Level 2 state
        │
        ├── active GovernanceAssignments
        ├── Role Rules / Position metadata
        ├── resource attributes and ownership
        ├── relationship attributes (GuardianLink, membership)
        └── time / expiry / revocation / access epoch
                         │
                 Authorization service (PDP)
                         │
          allow/deny + effective scope + field projection
                         │
        API / server action / job / file endpoint (PEP)
```

`policy.ts` هستهٔ pure decision باقی می‌ماند. loaderهای فعلی در `scoped-roles.ts` assignmentها
را به Grant تبدیل می‌کنند. برای هر resource، adapter باید رابطه‌ها و predicate قابل ترجمه به Prisma
را بسازد. PDP هرگز براساس نام UI یا URL تصمیم نمی‌گیرد.

### ۶.۲ Actionهای استاندارد

`view`, `create`, `edit`, `delete`, `approve`, `reject`, `inspect`, `export`, `manage`, `assign`,
`grant`, `revoke`, `delegate`, `audit`.

Actionهای سطح بالاتر باید به عملیات کوچک‌تر map شوند و به‌صورت implicit مجوز اضافی نسازند. مثال،
`manage` فقط وقتی معتبر است که کاتالوگ resource آن را تعریف کرده باشد.

### ۶.۳ Scope استاندارد

- platform فقط برای قراردادهای مشخص پلتفرم.
- organization.
- club و subdivision.
- group/team/member.
- event/program.
- attendance-list و report.
- resource/file/payment.
- organization member و رابطهٔ GuardianLink.

هر scope قبل از صدور Grant با foreign key و رابطهٔ سازمانی resolve می‌شود. شناسهٔ ارسال‌شده از
کلاینت به‌تنهایی scope محسوب نمی‌شود.

### ۶.۴ قوانین تعارض و چند نقش

- Grantهای فعال و معتبر برای subject جمع می‌شوند.
- هر `DENY` هم‌خوان با permission و subtree هدف، تصمیم را رد می‌کند.
- `ALLOW` فقط وقتی معتبر است که scope والد آن هدف را پوشش دهد.
- assignment منقضی، revoked، role بازنشسته یا کاربر غیرفعال هیچ Grantی تولید نمی‌کند.
- خطای بارگذاری policy، نبود resource adapter یا stale epoch fail-closed است.
- self-approval و self-review برای عملیات حساس ممنوع است.

### ۶.۵ تفویض

تفویض فقط برای Role Rule دارای `delegable=true` مجاز است. گیرنده باید عضویت فعال و Level 2
داشته باشد. scope گیرنده زیرمجموعهٔ منبع، `startsAt` و `expiresAt` او محدودتر یا برابر منبع، و
زنجیرهٔ `delegatedFromId` قابل ردیابی است. Ruleهای DENY و delegation ثانویه بدون کنترل منبع مجاز نیستند.

## ۷. کاتالوگ مرکزی و ماتریس مجوز

کاتالوگ versioned در یک package مشترک قرار می‌گیرد و برای هر resource، actionهای مجاز، scopeهای
قابل استفاده، سطح احراز، projection فیلدی، عملیات حساس و adapter سروری را ثبت می‌کند. نسخهٔ کاتالوگ
در audit و تصمیم policy ذخیره می‌شود.

علامت‌ها در ماتریس:

- `U` قابلیت شخصی کاربر با مالکیت خود.
- `S` فقط scope تخصیص‌یافته.
- `R` مشاهده یا اصلاح محدود Inspector.
- `A` نیازمند مجوز مدیریتی و Level 2.
- `F` دادهٔ حساس با projection/mask.
- `—` پیش‌فرض رد.

| ماژول / resource | view | create | edit | delete | approve/reject | inspect | export | manage / assign | scope پایه |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---|
| Explore / پست‌ها | U/S | S | مالک/S | مالک/S | A | R | A | A | سازمان/باشگاه/پست |
| Profiles | U | U | مالک | مالک | — | A | A/F | A | کاربر/عضویت |
| Clubs | S | A | S | A | A | R | A | A | سازمان/باشگاه |
| Subgroups | S | A | S | A | A | R | A | A | باشگاه/زیرگروه |
| Attendance | U/S | S | S | A | A | R | A/F | A | باشگاه/گروه/فهرست |
| Messaging | U/S | U/S | مالک/S | مالک/S | A | R | A/F | A | کاربر/گفت‌وگو/باشگاه |
| Notifications | U | A | مالک | A | — | R | A/F | A | کاربر/سازمان |
| Reading / Library | U/S | A | A | A | A | R | A | A | کاربر/سازمان |
| Personal growth | U/S | U/S | مالک/S | مالک/S | A | R | A/F | A | کاربر/باشگاه |
| Challenges | S | A | S | A | A | R | A | A | باشگاه/رویداد |
| Achievements | U/S | A | S | A | A | R | A | A | کاربر/باشگاه |
| Registration / Camps | U/S | U | مالک/A | A | A | R | A/F | A | program/application |
| Payments | مالک/A | U | مالک | A | A | R | A/F | A | transaction/organization |
| Financial management | —/A | A | A | A | A | R | A/F | A | organization/payment |
| File storage | مالک/S | U/S | مالک/S | A | — | R | A/F | A | file subject/scope |
| Mizban | S/A | A | S/A | A | A | R | A/F | A | organization/tenant/module |
| شبک | S/A | A | S/A | A | A | R | A/F | A | organization/authorized resource |
| Reports | S/A | — | — | — | — | R | A/F | A | authorized source scope |
| Admin dashboards | A | — | — | — | — | R | A/F | A | assigned organization |
| Governance | A | A | A | A | A | A | A | A | assigned organization/assignment |
| Future module | — تا ثبت adapter | — | — | — | — | — | — | — | کاتالوگ versioned |

این جدول قرارداد سطح محصول است. هر ماژول هنگام پیاده‌سازی باید resourceهای دقیق‌تر، field projection،
routeهای خود و تست مثبت/منفی را به کاتالوگ اضافه کند. `view` در جدول به‌معنای خواندن دادهٔ مجاز است،
نه دسترسی به همهٔ فیلدها.

## ۸. طراحی داده

### ۸.۱ مدل‌های موجود که حفظ می‌شوند

- `Organization`, `User`, `OrganizationMembership`.
- `GovernanceRole`, `GovernanceRule`, `GovernancePosition`, `GovernanceAssignment`.
- `GovernanceAudit`, `GovernanceReauthBudget`.
- `GuardianLink` و capabilityهای رابطه.
- مدل‌های باشگاه، زیرگروه، attendance، registration، payment، file و پیام‌رسان.

### ۸.۲ تغییرات افزایشی پیشنهادی

1. افزودن catalog version و شناسهٔ resource/action به audit، بدون حذف ستون‌های قبلی.
2. افزودن `accessEpoch` یا `policyVersion` در سطح Organization و در صورت نیاز کاربر.
3. افزودن index مرکب برای `(organizationId, userId, revokedAt, expiresAt)` و lookupهای role/scope.
4. افزودن جدول registry برای module adapterها در صورت نیاز runtime، با نسخه و وضعیت فعال.
5. افزودن projection policy برای fieldهای حساس، ترجیحاً در package مشترک و بدون ذخیرهٔ دادهٔ محرمانه در Rule.
6. نگه‌داشتن `delegatedFromId`, `startsAt`, `expiresAt`, `revokedAt` و audit history به‌صورت append-only.

Migrationها افزایشی، قابل اجرای چندباره و بدون حذف داده هستند. schema canonical در
`packages/core/database/prisma/bonyad-roshd/schema.prisma` باقی می‌ماند و migration از مسیر رسمی
Prisma 7 در `packages/core` اجرا می‌شود.

### ۸.۳ وضعیت Super Admin

حداقل تعداد اعمال نمی‌شود. قبل از حذف، تنزل یا غیرفعال‌سازی Super Admin، تراکنش باید هشدار واضح،
تأیید مجدد رمز و Level 2، ثبت reason و audit داشته باشد. اگر نتیجه هیچ Super Admin فعالی بود،
عملیات به مسیر recovery دوگانهٔ مورد اعتماد منتقل می‌شود و از UI عادی انجام نمی‌گیرد.

## ۹. Backend و API

### ۹.۱ لایه‌ها

- `authorization/catalog`: resource/action/scope metadata و version.
- `authorization/pdp`: evaluate pure policy و ABAC context.
- `authorization/loaders`: assignment، GuardianLink، membership و resource attributes.
- `authorization/pep`: helperهای `requirePermission`, `authorizeQuery`, `authorizeFieldProjection`.
- adapterهای هر ماژول برای ساخت predicate و projection.
- audit writer مشترک برای allow حساس، deny، grant، revoke، delegation و تغییر catalog.

هیچ route نباید مستقیماً با `role === 'ADMIN'` تصمیم بگیرد مگر در adapter سازگاری موقت که دارای
تاریخ حذف و تست باشد.

### ۹.۲ قرارداد تصمیم

```ts
type AuthorizationRequest = {
  subjectId: string
  organizationId?: string
  action: Action
  resource: Resource
  scope: Scope
  subjectIdForApproval?: string
  resourceAttributes?: Record<string, unknown>
}

type AuthorizationDecision = {
  allowed: boolean
  reason: 'ALLOW' | 'DENY' | 'EXPIRED' | 'REVOKED' | 'NO_MATCH' | 'STALE_POLICY' | 'L2_REQUIRED'
  effectiveScope?: Scope
  fieldMask?: string[]
  policyVersion: string
}
```

پاسخ API برای نبود مجوز باید قرارداد یکسان 403 یا 404 دامنه‌ای داشته باشد تا وجود resource محرمانه
لو نرود. endpoint فایل و دادهٔ حساس `private, no-store`، `nosniff` و projection محدود دارد.

### ۹.۳ عملیات مدیریتی

- ایجاد Role/Position، تغییر Rule، assignment، revoke و delegation در transaction `Serializable`.
- همهٔ عملیات مدیریتی Level 2 و re-auth کوتاه‌مدت دارند.
- target assignment باید کاربر فعال و عضویت سازمانی معتبر داشته باشد.
- تغییر مجوز با optimistic version و audit انجام می‌شود.
- عملیات approve/reject/financial review روی resource خود عامل ممنوع است.
- jobهای پس‌زمینه context مجوز immutable و scope مشخص دارند و پیش از اجرا دوباره بررسی می‌شوند.

### ۹.۴ APIهای پیشنهادی

| مسیر | کاربرد |
|---|---|
| `GET /api/governance/catalog` | کاتالوگ versioned resource/action و templateها |
| `GET /api/governance/effective` | مجوز مؤثر کاربر، scope، انقضا و field mask |
| `POST /api/governance/roles` | ساخت Role سفارشی در سازمان تخصیص‌یافته |
| `PATCH /api/governance/roles/[id]` | تغییر Rule با version و re-auth |
| `POST /api/governance/assignments` | تخصیص Role/Position با scope و انقضا |
| `POST /api/governance/assignments/[id]/revoke` | لغو زنده و ممیزی‌شده |
| `POST /api/governance/assignments/[id]/delegate` | تفویض محدود به Ruleهای delegable |
| `GET /api/governance/audit` | تاریخچهٔ grant/change/revoke/deny با scope و pagination |
| `GET /api/governance/preview` | شبیه‌سازی navigation و permission، بدون impersonation |
| `GET /api/governance/access-events` | epoch/SSE برای invalidation |

نام مسیرها با API فعلی `scoped-roles` سازگار نگه داشته می‌شود و تغییر شکستن قرارداد فقط با نسخهٔ
جدید انجام خواهد شد.

## ۱۰. رابط کاربری و داشبوردها

### ۱۰.۱ shell و navigation

- سرور navigation مجاز را از کاتالوگ و policy مؤثر تولید می‌کند.
- sidebar استاندارد Smart Organization فقط آیتم‌هایی را نشان می‌دهد که `view` همان route و scope را دارند.
- heading بدون فرزند مجاز حذف می‌شود.
- لینک مستقیم، route guard سروری و API همچنان مجوز را دوباره بررسی می‌کنند.
- تغییر epoch از SSE/Redis باعث refresh navigation و بستن کنترل‌های منقضی می‌شود.
- حالت loading/error/empty به‌صورت RTL و مطابق الگوی `FRONTEND_AGENT_TEMPLATE_PLAN.md` ساخته می‌شود.

### ۱۰.۲ داشبورد کاربر عادی

پروفایل، فعالیت‌های شخصی، Explore، پیام‌ها، مطالعه، رشد، چالش، ثبت‌نام، باشگاه و دستاوردهای
مجاز نمایش داده می‌شوند. دادهٔ مدیریتی و مالی خارج از projection کاربر نمایش داده نمی‌شود.

### ۱۰.۳ داشبورد مدیر میانی

بر اساس capability واقعی، کارت‌های attendance، اعضا، گزارش، امور مالی، بازرسی، ثبت‌نام، محتوا،
پیام و رویداد ظاهر می‌شوند. کارت بدون `view` حذف می‌شود و عملیات حساس بدون Level 2 disabled یا
پنهان می‌شود، اما endpoint سرور همچنان مرجع رد است.

### ۱۰.۴ پنل Super Admin

پنل فقط سازمان‌های تخصیص‌یافته را فهرست می‌کند و بخش‌های زیر را دارد:

- کاربران و عضویت‌های سازمانی.
- Roleهای سفارشی و Ruleهای action/resource.
- Positionهای سازمانی.
- Assignmentهای چندگانه، scope، شروع، انقضا و delegation chain.
- مجوز مؤثر و دلیل تصمیم هر permission.
- preview navigation و داشبورد بدون impersonation.
- templateهای قابل استفاده که همیشه به Ruleهای واقعی expand می‌شوند.
- تاریخچهٔ audit، deny و تغییر epoch.
- هشدار دادهٔ حساس، self-action، آخرین Super Admin و assignment منقضی.

## ۱۱. امنیت

- server-side authorization در همهٔ API، server action، loader، job و file endpoint.
- deny-by-default و fail-closed در خطا یا نبود policy.
- predicate سازمان/باشگاه در query و نه پس از دریافت کامل داده.
- کنترل مالکیت resource و جلوگیری از IDOR.
- deny صریح، scope path و زمان در یک تصمیم واحد.
- invalidation مشترک DB epoch و Redis/pub-sub پس از grant/revoke/role retire.
- refresh token و session claim منبع کامل مجوز نیستند و برای عملیات حساس دوباره load می‌شوند.
- audit بدون رمز، secret، CVV، فایل خام یا دادهٔ غیرضروری شخصی.
- log کردن actor، target، organization، action، resource، scope hash، outcome، reason و request id.
- rate limit و re-auth budget برای تغییرات مدیریتی.
- محافظت حساب Super Admin با Level 2، re-auth، اعلان تغییر، recovery و عدم impersonation.
- export و دسترسی مالی با projection، mask و reason.
- فایل خصوصی با endpoint دامنه‌ای، bucket خصوصی، بررسی scope زنده و `no-store`.
- برای Inspector، عملیات اصلاح فقط از actionهای ثبت‌شده و با ثبت یادداشت و actor انجام شود.

## ۱۲. مهاجرت و سازگاری

### فاز migration

1. inventory همهٔ role checkها، menuها، route guardها و APIهای مدیریتی.
2. ثبت resource/action فعلی در catalog بدون تغییر رفتار.
3. ساخت adapter برای ماژول‌های موجود و مقایسهٔ تصمیم با helper فعلی.
4. backfill Roleهای legacy به assignmentهای محافظه‌کارانه با scope سازمانی معتبر.
5. فعال‌کردن shadow evaluation و ثبت اختلاف تصمیم بدون رد درخواست.
6. مهاجرت تدریجی routeها به PEP مشترک.
7. حذف مسیرهای hardcoded پس از گذر regression و تأیید owner هر ماژول.
8. فعال‌کردن epoch مشترک و invalidate cache.
9. نگه‌داشتن rollback flag تا پایان دورهٔ پایش.

هیچ assignment قدیمی، دادهٔ باشگاه، فایل، پرداخت یا audit حذف نمی‌شود. نقش legacy فقط تا پایان
مهاجرت به‌عنوان fallback کنترل‌شده خوانده می‌شود و هر استفادهٔ آن metrics و تاریخ حذف دارد.

### backward compatibility

- session و `organizationId` فعلی حفظ می‌شوند.
- APIهای موجود با response فعلی کار می‌کنند و فیلدهای جدید additive هستند.
- `getClubScope` و `loadClubScope` adapter سازگاری می‌مانند.
- مسیرهای پیام‌رسانی، فایل، پرداخت کارت‌به‌کارت و میزبان از همان organization/resource scope استفاده می‌کنند.

## ۱۳. فازهای اجرا و معیار پذیرش

### فاز ۰ — قرارداد و خط مبنا

- catalog اولیه و نام‌گذاری resource/action تصویب شود.
- همهٔ routeها و role checkهای hardcoded inventory شوند.
- تصمیم‌های این سند در ADR ثبت و owner هر adapter تعیین شود.

**پذیرش:** فهرست route، resource و owner کامل باشد و هیچ ماژول جدید بدون adapter وارد نشود.

### فاز ۱ — هسته و داده

- access epoch، catalog version و indexها افزوده شوند.
- PDP/PEP مشترک، field projection و audit actionها ساخته شوند.
- shadow evaluation با تصمیم فعلی مقایسه شود.

**پذیرش:** تصمیم‌های policy pure تست شوند و اختلاف shadow صفر یا توضیح‌دار باشد.

### فاز ۲ — ماژول‌های پرریسک

- clubs/subgroups، attendance، registration، payments، file storage، guardian و messaging.
- query predicate و endpointهای خصوصی به adapter مشترک متصل شوند.
- مالی و Inspector projection و action جدا داشته باشند.

**پذیرش:** cross-organization، cross-club، IDOR، self-approval و field leakage رد شوند.

### فاز ۳ — پنل و navigation

- پنل Super Admin، effective permissions، preview و audit.
- sidebar و dashboard با catalog server-rendered شوند.
- Level 2 و re-auth در تمام mutationها.

**پذیرش:** یک کاربر با چند assignment، انقضا و revoke بدون logout، UI و API درست تغییر کنند.

### فاز ۴ — invalidation و چندنمونه‌ای

- DB epoch و Redis/pub-sub، refresh SSE، cache invalidation و job recheck.
- تست instanceهای موازی و قطع Redis با fail-closed.

**پذیرش:** revoke در همهٔ instanceها در بازهٔ توافق‌شده اثر کند و هیچ grant stale عملیاتی نشود.

### فاز ۵ — حذف fallback و پایش

- خاموش‌کردن shadow و fallback پس از دو چرخهٔ release.
- dashboard metrics برای deny، latency، policy error، expired assignment و privilege drift.
- مستندات عملیاتی و rollback نهایی.

**پذیرش:** lint، typecheck، build، تست‌های integration/security و مرور دستی پنل گذر کنند.

## ۱۴. وابستگی‌ها

- `packages/core` و schema canonical Prisma.
- NextAuth و پل هویت اجتماعی/بنیاد.
- PostgreSQL و migration chain.
- Redis برای epoch/pub-sub و cache invalidation.
- object storage خصوصی برای فایل‌ها.
- ساختار Smart Organization و الگوهای Metronic/RTL.
- قرارداد پیام‌رسانی و پرداخت کارت‌به‌کارت موجود.
- Level 2 identity و re-auth موجود.

## ۱۵. ریسک‌ها و کاهش

| ریسک | شدت | کاهش |
|---|---|---|
| اشتباه در backfill نقش legacy | بالا | shadow evaluation، migration افزایشی، rollback flag |
| bypass با route تازه | بحرانی | catalog adapter اجباری، lint/review و تست deny |
| cache stale پس از revoke | بحرانی | DB epoch، Redis/pub-sub و load زنده در عملیات حساس |
| نشت فیلد مالی/هویتی | بالا | projection فیلدی، mask، تست response schema |
| زنجیرهٔ تفویض بیش از اختیار منبع | بالا | `delegable`، scope ceiling، expiry ceiling و audit |
| قفل‌شدن Super Admin | بالا | تأیید صریح، recovery دوگانه، backup دسترسی و هشدار |
| پیچیدگی چند Role | متوسط | effective permission UI، deny precedence و explain decision |
| ناسازگاری دو دیتابیس | بالا | identity map معتبر، organization scope و deny در inconsistency |
| خطای UI در مخفی‌سازی | متوسط | route/API server guard و تست مستقیم URL |
| فشار policy در scale | متوسط | index، cache versioned با invalidation و اندازه‌گیری p95 |

## ۱۶. سناریوهای تست

### مثبت

- کاربر عادی پروفایل خود و دادهٔ عمومی مجاز را می‌بیند.
- مربی A attendance گروه خود را می‌بیند و مربی B گروه دیگر را.
- مدیر باشگاه فقط club تخصیص‌یافته را مدیریت می‌کند.
- Inspector منبع مجاز را می‌بیند و action اصلاح مجاز ثبت می‌کند.
- مدیر مالی فیش مجاز را با دادهٔ mask‌شده می‌بیند.
- کاربر چند Role و چند organization context را بدون ترکیب اشتباه scope استفاده می‌کند.
- assignment موقت تا پیش از expiry فعال و پس از آن رد می‌شود.
- parent فقط کودک دارای GuardianLink و capability معتبر را می‌بیند.
- Super Admin فقط سازمان‌های تخصیص‌یافته را در پنل می‌بیند.
- preview فقط navigation و تصمیم شبیه‌سازی‌شده تولید می‌کند.

### منفی و امنیتی

- کاربر عادی endpoint مدیریتی را مستقیم فراخوانی می‌کند و 403 می‌گیرد.
- manager از club دیگر با شناسهٔ دستکاری‌شده داده نمی‌گیرد.
- role title بدون Rule هیچ دسترسی نمی‌دهد.
- deny صریح با allow نقش دوم دور زده نمی‌شود.
- delegated role خارج از scope، بعد از expiry یا با Rule غیرقابل‌تفویض رد می‌شود.
- مدیر نمی‌تواند خودش را approve/review کند.
- Inspector عملیات غیرمجاز edit/delete/approve را نمی‌تواند انجام دهد.
- تغییر مجوز در نشست فعال navigation و API را invalid می‌کند.
- قطع یا خطای PDP نتیجهٔ allow ایجاد نمی‌کند.
- فایل، receipt، گزارش و export بدون scope زنده در دسترس نیستند.
- حذف Super Admin با تأیید ناقص، re-auth نامعتبر یا reason خالی رد می‌شود.
- هیچ endpoint با `role` client-supplied تصمیم نمی‌گیرد.

### تست‌های عملیاتی و عملکرد

- migration روی PostgreSQL آزمایشی خالی و دیتابیس دارای دادهٔ legacy.
- دو instance هم‌زمان با grant/revoke و Redis restart.
- p95 تصمیم authorization و query predicate تحت بار synthetic.
- audit retention، pagination و عدم ثبت secret/PII غیرضروری.
- browser در عرض‌های ۳۲۰، ۳۹۰، ۷۶۸ و ۱۲۸۰ برای navigation و dashboard.

## ۱۷. معیارهای پذیرش نهایی

- هر endpoint و server action دامنه‌دار یک PEP قابل شناسایی دارد.
- جدول resource/action/scope و owner هر ماژول در catalog ثبت شده است.
- هیچ Position یا عنوان مدیریتی بدون Rule مجوز ایجاد نمی‌کند.
- تمام assignmentهای مدیریتی expiry دارند و بعد از expiry مؤثر نیستند.
- deny precedence، delegation ceiling و multi-role union در تست‌ها تأیید شده‌اند.
- Super Admin فقط سازمان‌های تخصیص‌یافته را می‌بیند و عملیات مدیریتی او Level 2 دارد.
- parent، financial، file و messaging access با adapterهای مستقل و آزمون جداسازی کار می‌کنند.
- Inspector طبق actionهای صریح اجازهٔ اصلاح/یادداشت دارد و دسترسی خارج از scope ندارد.
- preview بدون impersonation کار می‌کند.
- revoke در نشست فعال و job پس‌زمینه اعمال می‌شود.
- audit برای grant/change/revoke/deny/delegate و عملیات حساس قابل جست‌وجو است.
- navigation و dashboard با مجوز مؤثر هم‌راستا هستند و route/API مستقل نیز امن‌اند.
- migration افزایشی، قابل rollback و بدون حذف داده است.
- build، typecheck، lint هدفمند، integration، security و browser smoke با evidence ثبت شده‌اند.

## ۱۸. rollback و recovery

1. تغییرات schema فقط با migration افزایشی و backup تأییدشده اجرا شوند.
2. rollout با feature flag و shadow mode انجام شود.
3. در اختلاف تصمیم، PEP به policy قبلی برگردد و audit اختلاف حفظ شود.
4. catalog version قبلی قابل انتخاب باقی بماند.
5. epoch جدید invalidate شود و cache به نسخهٔ قبلی برگردد.
6. assignmentهای جدید با audit و `revokedAt` خنثی شوند؛ حذف فیزیکی انجام نشود.
7. در قفل Super Admin، recovery خارج از UI با دو تأییدکنندهٔ مورد اعتماد، ثبت reason و بررسی backup انجام شود.
8. restore دیتابیس و Redis فقط در محیط جدا تمرین و سپس با runbook عملیاتی انجام شود.

## ۱۹. تصمیم‌های ثبت‌شده و پرسش‌های باز

### تصمیم‌های تأییدشده

- Super Admin فقط سازمان‌های تخصیص‌یافته را مدیریت می‌کند.
- همهٔ عملیات مدیریتی Level 2 می‌خواهند.
- Position مجوز ضمنی ندارد.
- DENY صریح مقدم است.
- تفویض فقط برای Ruleهای delegable و در همان scope/expiry است.
- چند assignment و چند سازمان هم‌زمان مجاز است.
- همهٔ مجوزهای مدیریتی انقضای اجباری دارند.
- GuardianLink جدا و ABAC-based باقی می‌ماند.
- مالی resource/field-level و mask‌شده است.
- Inspector امکان اصلاح و یادداشت محدود دارد.
- حداقل تعداد Super Admin اعمال نمی‌شود؛ کنترل تأییدی و recovery الزامی است.
- preview بدون impersonation است.
- invalidation مشترک DB epoch و Redis/pub-sub است.
- catalog مرکزی versioned با adapter ماژول‌هاست.
- انتشار مستندات با commit و push قابل راستی‌آزمایی در Desktop، Gitea و GitHub انجام می‌شود.

### پرسش‌های باقی‌ماندهٔ غیرمسدودکننده

- نام نهایی resourceهای «Mizban» و «شبک» پس از owner review هر ماژول.
- سقف زمانی استاندارد assignmentها، که در فاز ۰ باید توسط مالک محصول تعیین شود.
- مدت نگه‌داری audit و retention گزارش‌های مالی، که باید با سیاست سازمانی و قانونی نهایی شود.
- SLA هدف برای اثر revoke در instanceهای موازی، که برای sizing Redis و monitoring لازم است.

## ۲۰. منابع و مراجع

- `AGENTS.md`
- `docs/ENGINEERING_PROGRESS.md`
- `docs/roshdaneh/FILE_STORAGE_PLAN.md`
- `docs/roshdaneh/FRONTEND_AGENT_TEMPLATE_PLAN.md`
- `docs/roshdaneh/MESSAGING_PLAN.md`
- `docs/roshdaneh/registration/CARD_TO_CARD_PAYMENT_PLAN.md`
- `apps/roshdaneh/lib/governance/policy.ts`
- `apps/roshdaneh/lib/governance/scoped-roles.ts`
- `apps/roshdaneh/lib/governance/scoped-role-management.ts`
- `apps/roshdaneh/lib/governance/foundation-admin.ts`
- `apps/roshdaneh/lib/governance/reauth.ts`
- `packages/core/database/prisma/bonyad-roshd/schema.prisma`
- OWASP Authorization Cheat Sheet: <https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html>
- OWASP Authorization Patterns: <https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Patterns_Cheat_Sheet.html>
- NIST SP 800-162 ABAC: <https://csrc.nist.gov/pubs/sp/800/162/upd2/final>
- OPA deployment model, PDP/PEP: <https://www.openpolicyagent.org/docs/deploy>
