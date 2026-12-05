# کارت ۰-۳ — نتیجهٔ سنجش dev

تاریخ: 2026-11-26؛ مدیر SMO-M71؛ کارگر impl-erp؛ ایستگاه saeed/GapCode، همین ماشین 103.
سایت `erp-dev.localhost`، کانتینر `erp-dev-frappe`، HTTP فقط `127.0.0.1:8089`.

## نتیجه

| معیار | خروجی واقعی |
|---|---|
| نسخه | `smart_org 0.1.0 UNVERSIONED` در list-apps |
| installed_apps | ۱۲ اپ؛ ۱۱ اپ قبلی حفظ شده‌اند و smart_org اضافه شده |
| migrate نهایی | exit 0، صفر Traceback |
| Custom Field | ۱۳ رکورد: Detail=۸، Task=۵؛ شامل دو section |
| ربات | ۱۹ User فعال از نوع System User، ۱۹ Employee فعال، ۱۹ Designation |
| Company | آتیلیس/ATL، شبک/SHB، یوزیفای/UZF، آوین/AVN؛ همگی Iran/IRR |
| شرکت مادر | آتیلیس is_group=1؛ سه شرکت دیگر parent_company=آتیلیس |
| Activity Type | Agent Session و انتظار مشتری موجود؛ billing_rate هر دو صفر |
| انتظار مشتری | Detail با ورودی is_billable=1 پس از validate/save/submit برابر ۰؛ total_billable_hours و total_billable_amount صفر |
| سایر فعالیت‌ها | Agent Session با is_billable=1 همان ۱ ماند |
| tenant.apply مجدد | `{"created": {}, "total_created": 0}`؛ هش رکوردها بدون تغییر |
| migrate مجدد + apply | ۶۶۱ رکورد در ۱۶ نوع دادهٔ مرتبط: added=0، removed=0، changed=0 |
| recompute_all | `{"tasks": 2, "updated": 0}`؛ یک GROUP BY؛ modified ثابت |
| HTTP نهایی | `/desk` پاسخ ۲۰۰ بدون redirect؛ `frappe.auth.get_logged_user` پاسخ ۲۰۰ و Administrator |

سه خط آخر غیرخالی خروجی migrate:

```text
Enqueuing fresh build for wiki.frappe_wiki.doctype.wiki_document.wiki_sqlite_search.WikiSQLiteSearch.build_index
Syncing Studio App helpdesk for helpdesk
Queued rebuilding of search index for erp-dev.localhost
```

## نمونه‌های قابل مشاهده

ترتیب اعداد: tokens، cost بر حسب IRR، distinct sessions، distinct roles.

| سند | وضعیت سنجش | اعداد |
|---|---|---|
| TASK-2026-00001 | ابتدا فقط Timesheet خودش | 1500 / 1234 / 1 / 1 |
| TASK-2026-00002 | فرزند، وضعیت نهایی | 1500 / 1234 / 1 / 1 |
| TASK-2026-00001 | والد، وضعیت نهایی شامل فرزند | 3000 / 2468 / 2 / 1 |

Timesheetهای باقی‌مانده: `TS-2026-00001` و `TS-2026-00002`، هر دو submitted. هر کدام input=1000، output=500، cost=1234 و role=SMO.
سنجش‌های اضافه با savepoint و rollback اجرا شدند: نوه، session مشترک در زیرشاخه، role دوم، شناسه‌های خالی، نادیده‌گرفتن draft، cancel و صفرشدن برگ، on_trash پیش از حذف، حذف draft/cancelled، غیرقابل‌صورت‌حساب بودن انتظار مشتری و دست‌نخوردن سایر فعالیت‌ها. همه گذشتند؛ نمونهٔ اضافه‌ای باقی نماند.

## تفاوت‌ها و تله‌ها

- meta واقعی Activity Type گزینهٔ billable ندارد. اصلاح مدیر با hook روی child validate و اجرای helper در before_validate/validate والد پیاده شد؛ نرخ صفر به‌تنهایی کافی نبود.
- Genderهای اولیه صفر بودند؛ Gender استاندارد `Not Applicable` ساخته شد. تاریخ تولد ربات‌ها `2000-01-01`، تاریخ شروع `2026-11-26`، naming_series از meta. نقش Employee برای System User الزامی بود؛ بدون نقش desk، Frappe نوع کاربر را Website User می‌کند.
- Company نخست به‌علت نبود Warehouse Type=Transit شکست خورد؛ ایجاد استاندارد و idempotent این پیش‌نیاز مشکل را حل کرد. CoA مادر Standard Template/Standard است؛ ERPNext برای فرزندان خودکار Existing Company=آتیلیس را انتخاب می‌کند.
- flit-core در env نبود، نسخهٔ 3.12.0 از کش موجود با حالت offline نصب شد. editable install با no-index/no-deps/no-build-isolation انجام شد.
- `dev-sync.sh` executable نبود: با bash اجرا شد. نبود newline انتهای apps.txt باعث `paymentssmart_org` شد؛ همان فایل در همین bench به دو سطر اصلاح شد؛ اسکریپت میزبان تغییر نکرد.
- serve قدیمی پس از نصب import-error داد؛ دقیقاً یک `docker restart erp-dev-frappe` انجام شد و HTTP بعدی ۲۰۰ بود.
- Frappe در هر migrate دو Has Role مربوط به Workspace استاندارد Flow را بازسازی می‌کند. این دو رکورد متعلق به اپ نیستند؛ idempotence نقش‌ها با parenttype=User سنجیده شد. همهٔ نقش‌های کاربران بدون تغییر بودند. این محدودیت در ادعای «صفر تغییر» منظور شده است.
- خطای SQL اولیه به‌علت نام رزروشدهٔ alias یعنی usage، با alias برابر logged رفع شد؛ کل سنجش پذیرش پس از اصلاح گذشت.

## تحویل

فایل‌های تازه فقط زیر `erp/apps/smart_org/`: pyproject.toml، README.md، ACCEPTANCE.md، LICENSE، پکیج smart_org شامل __init__.py/hooks.py/setup.py/rollup.py/tenant.py/modules.txt، fixtures/custom_field.json، data/roles.json و tests/acceptance.py/idempotence.py.
هیچ کامیت یا stage انجام نشده است. تغییر پیشین ledger و فایل‌های bazaar متعلق به این کار نیستند. هیچ فایل frappe/erpnext، compose، پورت یا default_site تغییر نکرد. هیچ تماس یا تغییری در prod، CT100 یا erp-lab انجام نشد. build/update اجرا نشد.
وضعیت کارت: تمام معیارهای پذیرش اجرا و گذرانده شد؛ مورد باز یا مسدودکننده ندارد. نشست موقت HTTP Administrator پس از سنجش پاک شد.
