# HANDOFF — ETB-M16: deploy دهم انجام شد (۱۴۰۵/۰۸/۱۸)

> production روی `feae2301`. push نشد. دسترسی: `ssh -F ~/.claude/jobs/66438afd/tmp/ssh.cfg tav`.

## انجام شد
| کار | وضع |
|---|---|
| گیت احراز اجباری پس از ورود | `bb197e25` + `b7485bea` (پیام SERVICE_UNAVAILABLE) — PERSONNEL بی `isIdentityCurrent && isMobileCurrent` فقط complete-profile |
| حذف `as any` | `ba59470f` |
| تست مرورگر dev | گیت + مدیر سبز (`docs/etebar/testing/flows/wave-m16.json`، fixture باید بی‌احراز شود — BROWSER_NOTES.md)؛ ارقام فارسی سبز. **تست‌نشده:** انتقال موبایل، خارج از فهرست + تأیید مدیر، پیام سرویس |
| زحل prod | خطاهای ۲–۳ آبان = `INSUFFICIENT_CREDIT` کیف پول زحل؛ از ۴ آبان سالم. کیف پول خالی ⇒ همه پشت گیت |
| deploy دهم | `feae2301`؛ بکاپ `/opt/atlas-stack/backup/etebar-deploy-14050818/etebar_db-pre-etbm16-20261107T2106Z.dump`؛ rollback: `docker tag atlas/etebar:rollback-14050818 atlas/etebar:local` + `cd /opt/atlas-stack && sudo -n docker compose up -d --no-build --no-deps --force-recreate etebar`؛ migration نداشت؛ دود سبز |
| داده (تأیید سعید) | ۱۴۴ پرسنل دستی (بعد از اولین RosterImport ۲۰۲۶-۰۹-۱۵) ⇒ `APPROVED`؛ ۱۳۵ رکورد قدیمی‌تر عمداً دست نخورد. `registration.allowOffRoster=true` (ADMIN). برگشت: `etebar-rollback-etbm16.sql` همان پوشه |

## باز
1. سه سناریوی تست‌نشده‌ی بالا روی dev.
2. داده‌ی دستی (بند ۵ HANDOFF_ETB-M15): رضا جمالی کد ملی ۱۱رقمی، دو موبایل یک‌رقم‌کم، سه تلفن ثابت.
3. پایش شارژ کیف پول زحل.
