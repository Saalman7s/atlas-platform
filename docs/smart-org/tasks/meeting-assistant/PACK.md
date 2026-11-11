# smart-org / meeting-assistant — کارت‌های ۶ج، ۸، ۱۰ (`SMO-M53`)

spec: [`PLAN.md`](./PLAN.md) §۲، §۴ · وضع پیشین: [`HANDOFF.md`](./HANDOFF.md)
status: **فقط جدول مالکیت همین فایل.** کارت بعد از dispatch عوض نمی‌شود.
copy reference: `apps/smart-org/app/dashboard/meetings/**` (سبک UI موجود) · `services/transcriber/__checks__/live.check.js` (سبک check)
Commit prefix: `feat(smart-org):` مگر کارت چیز دیگری بگوید. migration لازم نیست (`audioDeletedAt` از کارت ۲ هست).

## جدول مالکیت

| # | کارت | وضع | agent | موج | paths | commit |
|---|---|---|---|---|---|---|
| [6a](cards/6a.md) | سیم‌کشی آرشیو MediaRecorder | ✅ | impl-build | 1 | `apps/smart-org/app/dashboard/meetings/[id]/_components/use-live-recorder.ts` | 1a321283 |
| [6b](cards/6b.md) | چک `/jobs` + README + env | ✅ | impl-build | 1 | `services/transcriber/__checks__/jobs.check.js`, `services/transcriber/README.md`, `apps/smart-org/.env.example` | cc9a3e1f |
| [6c](cards/6c.md) | اجرای واقعی `/jobs` روی ۴۰۳۷ | ✅ | impl-build | 2 | `services/transcriber/README.md` (فقط بخش سنجش) | c57e0839 |
| [6d](cards/6d.md) | آرشیو روی همان stream + پیام «پایان» | ✅ | impl-feature | 2 | `packages/core/voice/src/client/use-mic-recorder.ts`, `apps/smart-org/app/dashboard/meetings/[id]/_components/{use-live-recorder.ts,meeting-live.tsx}` | 4bfb3f08 |
| [8a](cards/8a.md) | بازبینی: خلاصه + مصوبه/تسک | ✅ | impl-feature | 1 | `apps/smart-org/app/dashboard/meetings/[id]/page.tsx`, `apps/smart-org/app/dashboard/meetings/[id]/_components/review-*.tsx`, `apps/smart-org/app/api/meetings/[id]/items/**` | fb846f3c |
| [8b](cards/8b.md) | بازبینی: متن با پخش + جزوه | ✅ | impl-feature | 2 | `apps/smart-org/app/dashboard/meetings/[id]/_components/review-{transcript,notes}*.tsx`, `apps/smart-org/app/api/meetings/[id]/audio/**` | 54313361 |
| [8c](cards/8c.md) | یک کلاینت S3 برای جلسه‌ها | ✅ | impl-chore | 3 | `apps/smart-org/lib/meetings/storage.ts`, `apps/smart-org/app/api/meetings/[id]/audio/**`, `apps/smart-org/scripts/meetings/retention.ts` | dbea7042 |
| [10a](cards/10a.md) | نگه‌داری صوت ۳۰ روز | ✅ | impl-feature | 1 | `apps/smart-org/scripts/meetings/retention.ts`, `apps/smart-org/scripts/meetings/systemd/meetings-retention.{service,timer}` | 38956471, 684473fd |
| [10b](cards/10b.md) | دیکته روی شرح تسک | ✅ | impl-feature | 1 | `apps/smart-org/app/dashboard/projects/[id]/tasks/_components/task-sheet.tsx` | d8ce76a7 |

## قاعده‌های خانه — در هر پرامپت واگذاری تکرار شود

1. checkout مشترک روی `main`: فقط `git add <مسیر خودت>`، `git status` پیش از کامیت؛ `push` ممنوع؛ worktree/برنچ نه.
2. ۳۰۱۹، ۴۰۳۶ و سرویس‌های `svc-*` زنده‌اند: هیچ restart/kill/`pkill`؛ `next dev` بالا نیاور. پورت آزمایشی فقط ۴۰۳۷ (saeed).
3. `/opt/transcriber` و `/srv/smart-org` مال root‌اند — دست نزن، فقط بخوان.
4. هر کارت ≤ یک لایه؛ اگر به ~۷۰ فراخوانی ابزار رسیدی، گزارش نیمه‌کاره بده (دو کارگر قبلی به سقف خوردند).
5. چیزی زیر `/tmp/transcriber-*` نگذار. موقت ⇒ `$CLAUDE_JOB_DIR/tmp` یا `mktemp -d`.
6. tsc اپ: `cd apps/smart-org && node_modules/.bin/tsc --noEmit -p .` (یا `../../node_modules/.bin/tsc`).
