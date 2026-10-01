# ورودهای dev — kalapix

> ⚠️ **این حساب‌ها فقط `localhost` dev هستند. هرگز روی هیچ سروری اجرا نشوند.**
> حساب‌های تولید (`forge` / `kalapics.ir`) توسط سعید، از طریق مرورگر و صفحهٔ
> `/users` خودِ اپ، ایجاد می‌شوند و در هیچ فایلی در این مخزن ثبت نمی‌شوند.

---

## جدول حساب‌های dev

| ایمیل | رمز | نقش |
|---|---|---|
| `saeed.redman@live.com` | `admin123kalapix` | `ADMIN` |
| `operator@kalapix.dev` | `operator123` | `OPERATOR` |

---

## اثبات ورود با `curl`

```bash
CSRF=$(curl -s -c /tmp/kpx.txt http://localhost:3009/api/auth/csrf \
  | sed 's/.*"csrfToken":"\([^"]*\)".*/\1/')
curl -s -D - -b /tmp/kpx.txt -c /tmp/kpx.txt -X POST \
  http://localhost:3009/api/auth/callback/password \
  --data-urlencode "csrfToken=$CSRF" \
  --data-urlencode "identifier=<ایمیل>" \
  --data-urlencode "password=<رمز>" \
  --data-urlencode "redirect=false" | grep -i set-cookie
```

موفق = `302` + هدر `set-cookie: next-auth.session-token=ey...`
شکست هم `302` می‌دهد ولی **بدون** آن کوکی.
