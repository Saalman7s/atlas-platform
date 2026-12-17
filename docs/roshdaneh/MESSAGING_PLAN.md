# طرح پیام‌رسان رشدانه — چت، گروه، کانال و اکسپلور روی Centrifugo

> Implementation update, 2026-12-16 — [Approved decisions, current contracts and operational limits](messaging/README.md). The proposal below is preserved as the original design record.


وضعیت: **طرح پیشنهادی، پیش از پیاده‌سازی** — ۱۴۰۵/۰۹/۲۵ (۲۰۲۶-۱۲-۱۵).
دامنه: اپ `apps/roshdaneh` روی `bonyad-roshd.ir` و زیرساخت `services` (`/opt/atlas/bonyad-roshd`).

> **تصمیم پایه:** همان تصمیم مستندات «سازمان هوشمند»: چت مال خودمان روی Postgres خودمان است و
> **Centrifugo** (سرور ترابری بلادرنگ نوشته‌شده با Go) **فقط ترابری زنده** است. Centrifugo
> تاریخچه، عضویت، مجوز و متن پیام را نگه نمی‌دارد؛ منبع حقیقت `Postgres` است و اگر Centrifugo
> بخوابد، REST و صفحه‌ها همچنان کار می‌کنند.
>
> مرجع‌های تصمیم: `aatilis_ops/اسناد/فنی/سازمان هوشمند/docs/02-architecture/معماری-روال‌های-ساختاریافته.md`
> (سیاست س۱ و بخش «پیام‌رسانی») و `atlas-platform/docs/smart-org/tasks/db-first/PLAN.md` کارت ۲-۲.

> **کد اپ:** کد یکپارچه‌شدهٔ میزبان/بنیاد در `apps/roshdaneh/bonyad` است و اپ عملیاتی روی
> `bonyad-roshd.ir` همان `apps/roshdaneh` است.

## ۱. وضعیت فعلی (سنجیده‌شده از کد)

### دیتابیس‌ها

| دیتابیس | Client | مدل‌های مرتبط |
|---|---|---|
| `roshdaneh_db` | `@prisma/roshdaneh-client` — `apps/roshdaneh/lib/db.ts` | `User`, `Conversation`, `Message` (فقط دونفره)، `Post`, `Comment`, `Club` قدیمی، `Notification` |
| `bonyad_roshd_db` | `@prisma/bonyad-roshd-client` — `apps/roshdaneh/bonyad/lib/db.ts` | `User` میزبان/سازمان، `GrowthClub`, `GrowthClubMember`, `GrowthPost`, `GrowthPostComment`, `GrowthPostReaction`, `PushJob`, `PushSubscription` |
| `UserIdentityMap` در `roshdaneh_db` | — | نگاشت `bonyadUserId` به کاربر رشدانه برای اتصال دو سیستم |

### آنچه امروز کار می‌کند

- **چت دونفره:** `/dashboard/messages` و `/dashboard/messages/chat/[id]`؛ APIهای
  `/api/messages` و `/api/messages/[id]`. گفت‌وگو با `userAId/userBId` و پیام با `Message.body`.
  ارسال به‌صورت REST است؛ صفحه فقط پس از ارسال `load()` می‌کند و **هیچ اتصال زنده یا polling
  ندارد**. خوانده‌شدن با `aLastReadAt/bLastReadAt` است.
- **کنترل دسترسی فعلی چت:** `activeSocialAccountIds` (حساب فعال)، `canSendDirectMessage`
  (حساب فعال + نبود `Block` در هر دو جهت). متن حداکثر ۴۰۰۰ کاراکتر.
- **اکسپلور:** `GET/POST /api/explore` روی `GrowthPost` در `bonyad_roshd_db` با صفحه‌بندی
  cursor؛ واکنش/دیدگاه/گزارش/پنهان‌کردن زیر `/api/explore/posts/*` و `/api/explore/reports/*`.
  عضو فعال باشگاه/مجموعه شرط دسترسی است (`getClubScope`).
- **باشگاه‌ها (گروه‌ها):** `GrowthClub` + `GrowthClubMember` + `GrowthClubSubdivision` در
  `bonyad_roshd_db`؛ APIهای `/api/clubs/*` و `/api/organizations/clubs/*` برای عضویت، نقش،
  زیرشاخه، فعالیت، چالش، پست باشگاه.
- **اعلان و پوش:** `Notification` در `roshdaneh_db`؛ صف `PushJob`/`PushSubscription` و worker
  در `apps/roshdaneh/lib/push-queue.ts` (از `instrumentation.ts` اجرا می‌شود). قابلیت ارسال
  اعلان درون‌برنامه‌ای و پوش روی HTTPS از قبل هست.
- **UI پیام‌ها:** صفحه `/dashboard/messages` زبانه‌های «همه/شخصی» و آیکون‌های `channel` و
  `institution` دارد، ولی فقط گفت‌وگوهای دونفره را از `/api/messages` می‌گیرد. **گروه و
  کانال در کد وجود ندارد** (در `docs/roshdaneh/ACTIVITY_ECOSYSTEM.md` به فاز بعد موکول شده).
- **زیرساخت `services`:** compose در `/opt/atlas/bonyad-roshd/docker-compose.yml`؛ سرویس‌های
  `db` (postgres 18، دو دیتابیس بالا) و `app` (پورت داخلی ۳۰۰۰، پورت میزبان `127.0.0.1:3019`،
  Traefik برای `bonyad-roshd.ir`). Centrifugo هنوز نصب نیست.

## ۲. معماری هدف

```
مرورگر رشدانه
  │  REST (Next.js API)                       WebSocket/SSE (Centrifugo)
  ▼                                           ▼
Next.js app (traefik: bonyad-roshd.ir) ──HTTP API──► Centrifugo (Go)  [فقط ترابری]
  │  خواندن/نوشتن Postgres + صدور JWT                │
  ▼                                                   │ push زنده
Postgres (roshdaneh_db + bonyad_roshd_db) ◄───────────┘  (پیام در DB نوشته می‌شود،
                                                          سپس به کانال Centrifugo publish می‌شود)
```

### اصول

1. **منبع حقیقت = Postgres.** هر پیام/رویداد اول در DB تراکنشی ثبت می‌شود؛ بعد publish به
   Centrifugo می‌رود. اگر publish شکست خورد، پیام در DB هست و کاربر با reconnect یا REST
   می‌بیند.
2. **Centrifugo فقط ترابری است.** تاریخچه در DB است؛ reconnect با `after=<lastMessageId>`
   پیام‌های جامانده را از REST می‌گیرد. بدون Centrifugo: polling سبک (مثلاً هر ۱۵ ثانیه در
   صفحه باز) جایگزین می‌شود و پیام‌ها خواندنی می‌مانند.
3. **احراز مجوز در سمت سرور.** صدور توکن اتصال/اشتراک فقط از API رشدانه و پس از بررسی
   نشست NextAuth، عضویت گفت‌وگو/کانال و حساب فعال انجام می‌شود. publish در کانال‌های گفت‌وگو
   فقط با API key سرور؛ کلاینت در این کانال‌ها حق publish ندارد.
4. **یکپارچگی با دو دیتابیس:** چت و اعضای آن در `roshdaneh_db` می‌ماند (کاربران و DM فعلی
   آن‌جا هستند). باشگاه‌ها و اکسپلور در `bonyad_roshd_db` می‌مانند و با شناسه (`growthClubId`،
   `growthPostId`) و `UserIdentityMap` به چت وصل می‌شوند. جابه‌جایی دادهٔ اکسپلور در این طرح
   نیست.
5. **سازگاری عقب‌رو:** `/api/messages` و `/api/messages/[id]` و مدل‌های فعلی تا پایان مهاجرت
   کار می‌کنند.

### نام کانال‌ها در Centrifugo

| کانال | نوع | چه کسی می‌گیرد | چه کسی publish می‌کند |
|---|---|---|---|
| `dm:<conversationId>` | مستقیم | دو طرف گفت‌وگو | فقط سرور (API رشدانه) |
| `group:<conversationId>` | گروه | اعضای فعال گروه | فقط سرور؛ رویدادهای گذرا (typing/presence) با اجازهٔ محدود کلاینت |
| `channel:<conversationId>` | کانال | پیروان/اعضای خواننده | فقط سرور/مدیر کانال از طریق API |
| `user:<userId>` | شخصی | خود کاربر | فقط سرور (اعلان/نشانگر خوانده‌نشدن) |
| `explore:<organizationId>` | اکسپلور | اعضای دارای دسترسی مجموعه | فقط سرور (پست/واکنش/دیدگاه تازه) |
| `post:<growthPostId>` | رشتهٔ یک پست | بازدیدکننده‌های مجاز | فقط سرور (دیدگاه/واکنش همان پست) |

نام‌ها namespace دارند؛ در تنظیمات Centrifugo برای هر namespace سیاست private/presence و
سقف اندازه پیام تعیین می‌شود. طول پیام در API هم مثل امروز حداکثر ۴۰۰۰ کاراکتر است.

## ۳. مدل داده پیشنهادی (در `roshdaneh_db`)

اسکیما: `packages/core/database/prisma/roshdaneh/schema.prisma` (submodule `packages/core`،
مخزن `atlas-core`). migration در همان مسیر `migrations/` با الگوی موجود.

### تغییرات `Conversation`

| فیلد | نوع | توضیح |
|---|---|---|
| `kind` | enum `ConversationKind` = `DIRECT` / `GROUP` / `CHANNEL` | پیش‌فرض `DIRECT` برای ردیف‌های قدیمی |
| `title` | `String?` | نام گروه/کانال |
| `description` | `String?` | توضیح کوتاه |
| `organizationId` | `String?` | محدودهٔ سازمانی (برای گروه/کانال سازمانی) |
| `growthClubId` | `String?` | پیوند اختیاری به `GrowthClub` در `bonyad_roshd_db` (گروه چت باشگاه) |
| `createdById` | `String?` | سازندهٔ گروه/کانال |
| `isReadOnly` | `Boolean @default(false)` | کانال‌ها: فقط مدیر/مالک پیام می‌فرستد |
| `archivedAt` | `DateTime?` | بایگانی بدون حذف داده |
| `lastMessageAt` | بدون تغییر | برای مرتب‌سازی فهرست گفت‌وگوها |

`userAId`/`userBId` و یکتایی `(userAId, userBId)` برای `DIRECT` حفظ می‌شوند و برای گروه/کانال
خالی (`nullable`) یا با فیلدهای جدا مدیریت می‌شوند. **تصمیم پیشنهادی:** nullable کردن
`userAId/userBId` در migration و افزودن constraint یکتا روی `DIRECT` (با index یکتا شرطی یا
همان unique موجود با null مجاز در Postgres). ردیف‌های فعلی دست‌نخورده می‌مانند.

### مدل جدید `ConversationMember`

| فیلد | نوع | توضیح |
|---|---|---|
| `id` | `String @id @default(cuid())` | |
| `conversationId` | `String` | FK به Conversation با cascade |
| `userId` | `String` | FK به User |
| `role` | enum `ConversationMemberRole` = `OWNER` / `ADMIN` / `MEMBER` / `FOLLOWER` | برای کانال: `ADMIN` ناشر، `FOLLOWER` خواننده |
| `lastReadAt` | `DateTime?` | خوانده‌شدن برای هر عضو (جای `aLastReadAt/bLastReadAt` در مدل جدید) |
| `mutedAt` | `DateTime?` | بی‌صدا کردن اعلان |
| `joinedAt` | `DateTime @default(now())` | |
| `leftAt` | `DateTime?` | خروج نرم؛ عضویت تاریخی می‌ماند |

`@@unique([conversationId, userId])` و index روی `[userId, conversationId]`.

**مهاجرت داده:** برای هر `Conversation` فعلی دو ردیف `ConversationMember` با نقش `MEMBER`
و `lastReadAt` از `aLastReadAt/bLastReadAt` ساخته می‌شود. ستون‌های قدیمی برای سازگاری یک
دوره باقی می‌مانند و کد جدید از `ConversationMember` می‌خواند.

### تغییرات `Message`

- فیلدهای فعلی (`id`, `conversationId`, `senderId`, `body`, `createdAt`) حفظ می‌شوند؛
  `body` همان متن پیام است.
- `clientId String?` — شناسهٔ یکتای تولیدشده در کلاینت برای جلوگیری از ارسال تکراری
  (`@@unique([conversationId, senderId, clientId])`؛ برای پیام‌های قدیمی null).
- `kind` enum `MessageKind` = `TEXT` / `SYSTEM` (پیش‌فرض TEXT؛ پیام سیستمی برای عضویت/تغییر نقش).
- `replyToId String?` — پاسخ به پیام (اختیاری، فاز بعد).
- `editedAt DateTime?` / `deletedAt DateTime?` — ویرایش/حذف نرم (اختیاری، فاز بعد).
- index روی `[conversationId, createdAt, id]` برای صفحه‌بندی و `[senderId]` در صورت نیاز.
- شناسه‌ها فعلاً `cuid` می‌مانند تا با کل کد سازگار باشند؛ ULID لازم نیست مگر در بازبینی
  بعدی. مرتب‌سازی با `createdAt` و در تساوی با `id` است (همان الگوی اکسپلور).

### اعلان و پوش

- با ثبت پیام در گروه/کانال/DM، برای اعضای دیگر (به‌جز فرستنده، غیربی‌صدا و غیرمسدود)
  `Notification` در `roshdaneh_db` ساخته می‌شود (نوع `message`) و در صورت آفلاین بودن،
  `PushJob` در صف موجود ثبت می‌شود (از همان worker و سقف‌های روزانهٔ موجود). سقف‌های پوش فعلی
  نباید با پیام‌های پرتکرار پر شوند؛ برای چت سقف/دستهٔ جدا یا ادغام پیام‌های متوالی در نظر
  گرفته می‌شود.
- نشانگر خوانده‌نشدن: شمارش از `Message` و `ConversationMember.lastReadAt`؛ فهرست گفت‌وگوها
  `unread` را برمی‌گرداند و رویداد `user:<userId>` می‌تواند نشانگر را زنده به‌روز کند.

## ۴. API پیشنهادی (بالای APIهای فعلی)

همه زیر `/api` در همان اپ Next.js، با `getServerSession(authOptions)` و بررسی حساب فعال
(همان `activeSocialAccountIds`). پاسخ‌ها `Cache-Control: private, no-store`.

| مسیر | کار |
|---|---|
| `POST /api/realtime/token` | صدور JWT اتصال Centrifugo برای نشست فعلی (`sub=userId`، `exp` کوتاه، مثلاً ۱ ساعت) |
| `POST /api/conversations/:id/realtime-token` | صدور JWT اشتراک کانال (`dm:/group:/channel:` یا `user:`) بعد از بررسی عضویت |
| `GET /api/conversations?kind=&cursor=` | فهرست گفت‌وگوها (DM/گروه/کانال) با `lastMessage`، `unread`، `role`، `lastMessageAt` |
| `POST /api/conversations` | ساخت DM (همان رفتار فعلی) یا گروه/کانال (`kind`, `title`, `memberIds`, `growthClubId?`, `organizationId?`) |
| `GET /api/conversations/:id` | جزئیات + اعضا + نقش بیننده |
| `PATCH /api/conversations/:id` | عنوان/توضیح/بایگانی/بی‌صدا کردن (فقط مالک/مدیر) |
| `POST /api/conversations/:id/members` و `DELETE .../members/:userId` | افزودن/حذف عضو، تغییر نقش (فقط مالک/مدیر) |
| `POST /api/conversations/:id/read` | ثبت `lastReadAt` تا آخرین پیام/شناسهٔ داده‌شده |
| `GET /api/conversations/:id/messages?before=&after=&limit=` | صفحه‌بندی پیام‌ها؛ `after` برای پرکردن فاصله پس از reconnect |
| `POST /api/conversations/:id/messages` | ثبت پیام با `clientId` (idempotent) و publish به Centrifugo؛ برگرداندن پیام ذخیره‌شده |
| `PATCH/DELETE /api/conversations/:id/messages/:messageId` | ویرایش/حذف نرم (فاز بعد، فقط فرستنده/مدیر) |
| `GET /api/messages` و `POST /api/messages` و `/api/messages/[id]` | نگه‌داری سازگاری؛ در پشت روی مدل جدید (DM) نگاشت شوند |
| `GET /api/explore` و `/api/explore/posts/*` | بدون تغییر قرارداد؛ در نقاط ایجاد/واکنش/دیدگاه رویداد Centrifugo publish شود |
| `POST /api/explore/realtime-token` | توکن اشتراک `explore:<organizationId>` و `post:<postId>` با بررسی همان دسترسی فعلی |

### رویدادهای Centrifugo (JSON)

- `message.created` — `{ conversationId, message: { id, clientId, senderId, body, kind, createdAt } }`
- `message.updated` / `message.deleted` — فاز بعد
- `conversation.read` — `{ conversationId, userId, lastReadAt }` (اختیاری)
- `typing` — `{ conversationId, userId }` (گذرا، بدون ذخیره در DB)
- `post.created` / `post.reaction` / `post.comment` — `{ postId, organizationId, ... }`
- `notification.unread` — `{ unreadCount }` روی `user:<userId>` (اختیاری)

## ۵. جریان ارسال و دریافت

1. کاربر در UI پیام می‌نویسد؛ کلاینت یک `clientId` می‌سازد و به `POST /api/conversations/:id/messages` می‌فرستد.
2. سرور در یک تراکنش: بررسی عضویت/عضویت کانال/`isReadOnly`/`Block`/سقف نرخ، درج `Message` با
   یکتایی `clientId`، به‌روزرسانی `Conversation.lastMessageAt`، ساخت اعلان/پوش برای دیگران.
3. سرور به HTTP API Centrifugo با `channel` مناسب و `data=message.created` publish می‌کند.
   خطای publish فقط لاگ می‌شود؛ پاسخ موفق به کلاینت بسته به درج DB است.
4. کلاینت‌های عضو که به کانال subscribe کرده‌اند رویداد را می‌گیرند و پیام را با `id`/`clientId`
   در فهرست dedupe می‌کنند. فرستنده هم تأیید محلی را با پاسخ سرور جایگزین می‌کند.
5. کلاینت در قطع اتصال: نمایش وضعیت «اتصال دوباره…»، polling سبک REST، و پس از وصل شدن
   `GET .../messages?after=<lastMessageId>` برای گرفتن پیام‌های جامانده و سپس subscribe دوباره.
6. صفحه فهرست گفت‌وگوها با رویداد `message.created` آخرین پیام و `unread` را به‌روز می‌کند؛
   یا از polling استفاده می‌کند.

## ۶. اجرای Centrifugo روی `services`

### سرویس در compose

در `/opt/atlas/bonyad-roshd/docker-compose.yml` سرویس تازه‌ای اضافه می‌شود (هم‌شبکهٔ `internal`
و `proxy`):

- ایمیج: نسخهٔ پایدار pin‌شدهٔ Centrifugo v6 (در صورت نیاز از آینهٔ موجود، مثل الگوی
  `docker.arvancloud.ir`؛ نباید `latest` شناور باشد).
- کانفیگ: فایل `/opt/atlas/bonyad-roshd/centrifugo/config.json` (یا YAML) با mount فقط‌خواندنی؛
  در git نیست (مثل `.env`). نمونهٔ بدون راز در مستندات/مخزن نگه داشته می‌شود.
- پورت داخلی ۸۰۰۰؛ **هیچ پورت میزبان باز نمی‌شود** (`expose` نه `ports`). healthcheck روی
  `/health` (یا مسیر معادل نسخه) و `restart: unless-stopped`.
- Traefik: روتر `Host(\`bonyad-roshd.ir\`) && PathPrefix(\`/realtime\`)` با priority بالاتر از
  روتر اپ (مثلاً 210)، TLS همان certresolver، و middleware حذف پیشوند `/realtime` تا
  Centrifugo درون‌شبکه‌ای مسیرهای `/connection/websocket` و `/api` خودش را ببیند.
  آدرس کلاینت: `wss://bonyad-roshd.ir/realtime/connection/websocket`.
- `allowed_origins` فقط `https://bonyad-roshd.ir`؛ namespaceها و سیاست private در کانفیگ.
- پنل مدیریت/داشبورد Centrifugo در معرض اینترنت نیست؛ در صورت نیاز فقط از داخل شبکه.

### متغیرها و رازها

- `.env` روی services (با backup قبل از تغییر، مثل روتین قبلی):
  `CENTRIFUGO_TOKEN_HMAC_SECRET_KEY` (امضای JWT اتصال/اشتراک)، `CENTRIFUGO_API_KEY`
  (publish از اپ)، و در اپ: `CENTRIFUGO_URL` (داخلی، مثل `http://centrifugo:8000`)،
  `CENTRIFUGO_API_KEY`، `CENTRIFUGO_TOKEN_SECRET`، `NEXT_PUBLIC_CENTRIFUGO_WS_URL`.
- رازها تصادفی و قوی ساخته می‌شوند؛ در git/چت چاپ نمی‌شوند. مقدارهای `NEXT_PUBLIC_*` در
  زمان build ایمیج inline می‌شوند ⇒ باید در `docker/docker-bake.hcl`/CI هم به‌عنوان build arg
  یا مقدار پیش‌فرض پایدار تنظیم شود (یا آدرس WS در زمان اجرا از یک endpoint `/api/realtime/config`
  خوانده شود تا نیاز به build arg نباشد — **تصمیم پیشنهادی: endpoint پیکربندی زمان اجرا**).
- `Dockerfile`/`entrypoint.sh` فعلی با تغییرات جدید فقط اگر نیاز به env تازه‌ای باشد تغییر
  می‌کند؛ خود Centrifugo کانتینر جداست.

### کتابخانهٔ کلاینت

- کلاینت JS رسمی Centrifugo (`centrifuge` یا `@centrifuge/centrifuge-js`) به dependencyهای
  `apps/roshdaneh` اضافه می‌شود (از Verdaccio/registry تنظیم‌شدهٔ CI). اگر نصب از registry
  ممکن نبود، پیاده‌سازی سبک WebSocket خودمان با پروتکل Centrifugo **پیشنهاد نمی‌شود**؛ اول
  نصب بستهٔ رسمی بررسی شود.
- یک ماژول `lib/realtime/client.ts` در اپ: اتصال singleton، دریافت توکن اتصال از
  `/api/realtime/token`، subscribe با توکن کانال، reconnect با backoff، و callback رویدادها.
  هوک‌های React برای پیام‌ها/فهرست گفت‌وگو/اکسپلور.

## ۷. گروه‌ها، کانال‌ها و اکسپلور

### چت مستقیم (DM)

- همان رفتار فعلی + اتصال زنده؛ فهرست و صفحهٔ گفت‌وگو از API واحد جدید می‌خوانند ولی
  `/api/messages` سازگار می‌ماند.
- قوانین: فقط دو طرف عضو؛ `Block` در هر دو جهت مانع ارسال است؛ پیام برای هر دو طرف یکسان
  نمایش داده می‌شود؛ اعلان/پوش با سقف موجود.

### گروه‌ها (تصمیم سعید ۱۴۰۵/۰۹/۲۵)

- **فقط گروه هر باشگاه.** گروه مستقل کاربری ساخته نمی‌شود.
- هر `GrowthClub` یک گروه چت linked دارد (`Conversation(kind=GROUP)` با `growthClubId`).
  ساخت گروه در اولین باز کردن چت باشگاه یا با رویداد پذیرش عضویت به‌صورت idempotent انجام
  می‌شود؛ unique روی `(growthClubId, kind=GROUP)` جلوی تکرار را می‌گیرد.
- اعضای فعال باشگاه (`GrowthClubMember` با وضعیت فعال) به عضویت گروه افزوده و با خروج/رد
  شدن حذف می‌شوند؛ همگام‌سازی در سرویس‌های پذیرش/خروج/تغییر وضعیت عضو باشگاه صدا زده
  می‌شود. مدیر باشگاه نقش `OWNER/ADMIN` می‌گیرد و می‌تواند عنوان/توضیح را تغییر دهد یا
  گروه را بایگانی کند.
- دسترسی: عضویت فعال در باشگاه و عضویت در گروه؛ پیام‌های سیستمی (`kind=SYSTEM`) برای
  عضویت/خروج/تغییر نقش.

### کانال‌ها (تصمیم سعید ۱۴۰۵/۰۹/۲۵)

- کانال = `Conversation(kind=CHANNEL, isReadOnly=true)`؛ **فقط مدیر سازمان** کانال می‌سازد.
- مدیر سازمان برای هر کانال می‌تواند **یک یا چند مدیر کانال** تعیین کند
  (`ConversationMemberRole=ADMIN`). فقط مدیران کانال (`OWNER/ADMIN`) پیام می‌فرستند؛ بقیه
  `FOLLOWER` هستند و فقط می‌خوانند (و می‌توانند نشانگر خوانده‌شدن/بی‌صدا را عوض کنند).
- کانال سازمانی برای اعلان‌ها/رویدادها (از جمله اعلان‌های مدیریت که امروز با
  `/api/notifications` broadcast می‌شود) می‌تواند کانال رسمی باشد.
- کانال‌ها در فهرست پیام‌ها با آیکون `Megaphone` نمایش داده می‌شوند؛ زبانه‌های صفحهٔ پیام‌ها
  به «همه / شخصی / گروه‌ها / کانال‌ها» گسترش می‌یابد و فیلتر `kind` از سرور می‌آید.
- محدودیت‌ها: حداکثر تعداد عضو/مدیر در فاز اول تعریف می‌شود؛ گزارش/مسدودسازی محتوا برای
  کانال و گروه از الگوی `GrowthPostReport`/گزارش‌های موجود الگو می‌گیرد (فاز بعد).

### اکسپلور

- `GrowthPost` و APIهای فعلی منبع حقیقت می‌مانند؛ هیچ داده‌ای جابه‌جا نمی‌شود.
- رویدادهای زنده: پس از `POST /api/explore`، واکنش و دیدگاه، سرور به `explore:<orgId>` و
  `post:<postId>` publish می‌کند؛ کلاینت‌های صفحهٔ اکسپلور پست/شمارندهٔ واکنش/دیدگاه را بدون
  refresh به‌روز می‌کنند. برای کاربرانی که عضو کانال نیستند یا دسترسی ندارند، توکن اشتراک صادر
  نمی‌شود و صفحه با REST کار می‌کند.
- دیدگاه‌های پست همان `GrowthPostComment` در `bonyad_roshd_db` هستند؛ اگر لازم شد، لینک به
  گفت‌وگوی گروهی/کانال از طریق `metadata` یا جدول واسط در فاز بعد (خارج از دامنهٔ فاز اول).
- اعلان‌های اکسپلور (واکنش/دیدگاه/گزارش) از سیستم Notification/Push موجود استفاده می‌کنند.

### اتصال دو دیتابیس

- چت (Conversation/Message/ConversationMember) در `roshdaneh_db` است و `User` آن‌جا مرجع
  کاربر اجتماعی است.
- `GrowthClub`/`GrowthPost` در `bonyad_roshd_db` هستند و با `growthClubId`/`growthPostId`
  (رشته) به چت ارجاع می‌دهند. برای نگاشت کاربران در مسیرهای باشگاه از `UserIdentityMap`
  استفاده می‌شود؛ در API چت عضویت GrowthClub با همان شناسه‌های نگاشت‌شده بررسی می‌شود.
- اگر در پیاده‌سازی معلوم شد که نگاشت کاربران برای همهٔ اعضای باشگاه کامل نیست، migration
  backfill کوچک برای `UserIdentityMap` یا استفاده از همان کاربر رشدانه در مسیر باشگاه لازم
  می‌شود؛ در فاز ۱ بررسی و ثبت می‌شود.

## ۸. فازهای اجرا و معیار پذیرش

### فاز ۰ — تصمیم‌ها و آماده‌سازی (کد کم)

- پاسخ به سؤال‌های باز §۱۰ و ثبت در همین سند.
- backup از `roshdaneh_db` و `bonyad_roshd_db` روی services؛ rehearsal migration روی کپی/دیتابیس
  آزمایشی.
- بررسی نصب بستهٔ `centrifuge` از registry در دسترس CI و اپ.

**پذیرش:** تصمیم‌ها ثبت‌شده؛ backup و مسیر rollback مشخص؛ بستهٔ کلاینت قابل نصب.

### فاز ۱ — مدل داده و REST چندنوعی (بدون Centrifugo)

- migration اسکیما: enumها، `ConversationMember`، فیلدهای Conversation/Message، backfill
  DMهای فعلی.
- APIهای `/api/conversations*`، `/api/realtime/token` (صدور JWT حتی پیش از اتصال)، سازگاری
  `/api/messages*`.
- تست‌های integration در `apps/roshdaneh` برای: دسترسی DM (Block/حساب غیرفعال)، گروه باشگاه،
  عضویت/نقش، کانال فقط‌خواندنی و مدیران کانال، idempotency با `clientId`، صفحه‌بندی
  `before/after`، unread.

**پذیرش:** `typecheck`/تست‌های واحد و integration سبز؛ migration روی کپی DB موجود بدون از
دست رفتن DMها؛ `/api/messages` قدیمی همچنان جواب می‌دهد؛ دو کلاینت ترمینال/مرورگر با REST
پیام گروه/کانال را می‌بینند.

### فاز ۲ — Centrifugo روی `services` و چت زنده

- افزودن سرویس Centrifugo به compose روی services، کانفیگ، رازها، Traefik path `/realtime`،
  healthcheck، backup از compose/`.env`.
- publish از API پیام به کانال درست؛ endpoint پیکربندی runtime؛ کلاینت realtime در
  صفحهٔ پیام‌ها/چت با reconnect و fallback polling.
- تست زندهٔ دو مرورگر: پیام DM/گروه بدون refresh در هر دو طرف؛ spectator بی‌عضویت توکن
  نمی‌گیرد و رویداد نمی‌بیند؛ با خاموش کردن Centrifugo صفحه خطای مرگبار نمی‌دهد و با REST
  کار می‌کند.

**پذیرش:** سلامت Centrifugo سبز؛ نشانگر اتصال در UI؛ تحویل زنده و بازیابی پیام جامانده؛
بدون publish از کلاینت در کانال‌های گفت‌وگو.

### فاز ۳ — گروه‌ها و کانال‌ها در UI

- صفحهٔ `/dashboard/messages`: زبانه‌ها/فیلترها، گروه‌های باشگاه، نقش‌ها، تنظیمات گروه،
  کانال فقط‌خواندنی با مدیران کانال، فهرست و اعلان‌های هر کدام.
- گروه چت هر `GrowthClub` و همگام‌سازی اعضای فعال باشگاه؛ ساخت کانال فقط با مدیر سازمان و
  تعیین یک یا چند مدیر کانال.
- نمایش تفکیک نقش پیام‌ها (مدیر/عضو/سیستم) و نشانگر خوانده‌نشدن/بی‌صدا.

**پذیرش:** آزمون‌های UI دستی روی staging/محیط واقعی؛ GCSE: عضو عادی در کانال نمی‌تواند
بنویسد؛ عضو غیرفعال باشگاه وارد گروه نمی‌شود؛ خروج عضو دسترسی را می‌بندد.

### فاز ۴ — اکسپلور زنده، اعلان و پوش

- publish رویدادهای اکسپلور (پست تازه، واکنش، دیدگاه) و subscribe در صفحهٔ اکسپلور با توکن
  مجوزدار.
- اعلان درون‌برنامه‌ای و PushJob برای پیام‌های چت با ادغام/سقف مناسب؛ بی‌صدا کردن؛ نشانگر
  unread زنده.
- آزمون: واکنش/دیدگاه دومرورگری زنده؛ پوش برای پیام آفلاین؛ عدم ارسال پوش برای فرستنده/بی‌صدا.

**پذیرش:** رویدادهای اکسپلور زنده؛ پوش قابل مشاهده روی دستگاه HTTPS؛ کاربر بی‌دسترسی رویداد
نمی‌گیرد.

### فاز ۵ — سخت‌سازی، استقرار و پایش

- محدودیت نرخ ارسال/ساخت گروه، گزارش محتوای گروه/کانال (در صورت نیاز)، پاک‌سازی نرم/retention،
  لاگ بدون متن پیام‌های خصوصی، متریک‌های Centrifugo و صف پوش.
- به‌روزرسانی `IMPLEMENTATION_MAP.md` و `ACTIVITY_ECOSYSTEM.md`؛ اجرای CI (build/deploy) با
  `force_apps=roshdaneh`؛ backup بعد از migration؛ rollback تصویر/مایگریشن.
- مستند راهبري: چطور Centrifugo را restart/backup کنیم، چطور رازها را بچرخانیم.

**پذیرش:** استقرار روی `bonyad-roshd.ir` سالم (`/api/health` = 200)؛ چک‌لیست آزمون دستی
چت/گروه/کانال/اکسپلور؛ مستند به‌روز.

## ۹. ریسک‌ها و تصمیم‌های کاهشی

| ریسک | کاهش |
|---|---|
| قطع Centrifugo | REST/polling همیشه فعال؛ publish بعد از commit و خطای publish فقط لاگ |
| نشت داده/عضویت | صدور توکن فقط در سرور با بررسی عضویت؛ namespace private؛ آزمون spectator |
| از دست رفتن DMهای فعلی | migration فقط افزایشی + backfill + backup/rehearsal + سازگاری `/api/messages` |
| پیام تکراری با reconnect/retry | `clientId` یکتا و dedupe در کلاینت |
| بار زیاد پوش چت | ادغام/سقف دسته‌ای برای چت جدا از سقف‌های فعلی؛ احترام به `mutedAt` |
| دو دیتابیس و ناهماهنگی کاربر | `UserIdentityMap` + آزمون‌های integration؛ migration backfill در صورت نیاز |
| راز در build/git | رازها فقط در `.env` سرور؛ آدرس WS از endpoint runtime نه build arg |

## ۱۰. تصمیم‌های ثبت‌شده (سعید، ۱۴۰۵/۰۹/۲۵)

1. **گروه‌ها:** فقط گروه چت هر باشگاه؛ گروه مستقل کاربری ساخته نمی‌شود.
2. **کانال‌ها:** فقط مدیر سازمان کانال می‌سازد و می‌تواند یک یا چند مدیر برای هر کانال تعیین
   کند که در آن بنویسند؛ بقیه فقط می‌خوانند.
3. **اکسپلور:** پست تازه + واکنش + دیدگاه بدون refresh زنده به‌روز می‌شوند
   (`explore:<orgId>` و `post:<postId>`).
4. **اعلان پیام:** پوش فقط برای DM، اشاره‌ها و کانال رسمی؛ گروه‌های باشگاه اعلان
   درون‌برنامه‌ای می‌گیرند.

### Implementation checkpoint — 2026-12-17

- Phase 0. Explicit enrollment by club managers supersedes automatic enrollment in section 8. Groups and channels start at the current membership boundary. Use transactional room sequences and content-free invalidations with authorized REST reads.
- Phases 1–3. Existing handlers, room UI and local Centrifugo integration remain in place. A denied messaging tab now covers the personal realtime token endpoint. Explore uses a separate token.
- Phase 4. Exclude restricted seats from live fan-out and notification creation. Check the current restriction again before delivering queued push. Restoring a tab does not grant room membership.
- Phase 5. Production service configuration, off-host recovery, HTTPS device push and deployment acceptance remain unverified. No production changes.

### Verification checkpoint — 2026-12-17

- Existing Phase 1 messaging migration, membership model, REST compatibility, realtime token endpoint, and browser test harness are present in the repository.
- Application TypeScript verification passed with `tsc --noEmit`.
- Remaining release work is operational verification of Centrifugo, HTTPS push, off-host recovery, and staging browser acceptance. These require a configured non-production environment and remain unverified.

### Verification checkpoint — 2026-12-17 (follow-up)

- REST fallback, reconnect scheduling, visibility/online handling, token renewal, and unauthorized subscription handling are implemented in `lib/messaging/client.ts`.
- The repository's default Vitest configuration excludes `*.integration.test.ts`; the targeted integration file was discovered but intentionally not executed by the default runner. No PASS claim is made for database integration without its configured test database.
- No production-only configuration was changed. Remaining work is staging Centrifugo and HTTPS acceptance.

### Progress checkpoint — 2026-12-17

- Messaging implementation is beyond the 20% reminder threshold. Phases 1–3 are implemented in code, including REST compatibility, membership and role enforcement, realtime token authorization, fallback polling, and browser test harness.
- The remaining release-critical work is environment-dependent: a dedicated staging host, Centrifugo service, HTTPS device subscription, two authorized browser profiles, and off-host recovery storage.
- No staging host or Centrifugo runtime is configured in this workspace, so live delivery and recovery results cannot be truthfully marked PASS.
- Next required input is a non-production staging URL and test account/device access. Production credentials must not be used.
### Progress checkpoint — 2026-12-17 (phases 4–5)

- Push queue controls are implemented and covered by existing policy/integration tests. Local Web Push unit tests pass (3/3).
- `docs/roshdaneh/messaging/centrifugo.json` provides non-production-safe channel and token restrictions.
- Staging-only gates remain Centrifugo runtime, two-browser live delivery, HTTPS device push, and off-host recovery. They cannot be marked PASS without a configured staging host.
- Current implementation is approximately 65–70% of the plan. The 80% gate requires the four staging checks above plus recorded evidence.

