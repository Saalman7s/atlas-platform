# Smart Org 0.1.0

پایهٔ ERP سازمان هوشمند: اطلاعات مصرف AI روی Timesheet Detail، جمع مصرف روی Task و زیرشاخه‌هایش، چهار شرکت و ربات‌های نقش‌های سازمان. هیچ DocType تازه‌ای ندارد؛ فقط ERPNext/HRMS و Custom Field.

## نصب و به‌روزرسانی dev

منبع حقیقت `erp/apps/smart_org/`؛ تنها سایت مجاز این کارت `erp-dev.localhost` در کانتینر `erp-dev-frappe` روی ایستگاه 103 است.

```bash
bash ./erp/dev-sync.sh smart_org
docker exec erp-dev-frappe bash -lc 'cd /home/frappe/frappe-bench && ./env/bin/pip install -e apps/smart_org --no-build-isolation --no-deps --no-index && bench --site erp-dev.localhost install-app smart_org'
docker exec erp-dev-frappe bash -lc 'cd /home/frappe/frappe-bench && bench --site erp-dev.localhost migrate'
```

پس از هر تغییر: sync و migrate؛ `bench build` لازم نیست. اسکریپت sync هنگام تحویل executable نبود، بنابراین با bash اجرا شد. اگر انتهای `sites/apps.txt` newline نداشته باشد، sync نام‌ها را می‌چسباند؛ نصب اول `paymentssmart_org` را به دو سطر `payments` و `smart_org` اصلاح کرد. `default_site` تغییر نکرد.

flit-core ابتدا در env نبود؛ نسخهٔ 3.12.0 از کش موجود با `uv pip install --python ./env/bin/python --offline flit-core` نصب شد. دانلود شبکه‌ای انجام نشد. اگر کش موجود نیست، نصب متوقف شود. پس از نصب editable، فرایند serve قدیمی ممکن است `No module named smart_org` بدهد؛ یک restart همان کانتینر dev کافی است.

## فیلدها و rollup

۱۳ Custom Field در `smart_org/fixtures/custom_field.json`: دو section، هفت فیلد روی Timesheet Detail و چهار جمع فقط‌خواندنی روی Task. همه `no_copy=1`؛ فقط `ai_session_code` و `ai_cost` در لیست Detail ظاهر می‌شوند. مبلغ‌ها IRR هستند. محل section از آخرین فیلد meta به‌جز فیلدهای همین اپ محاسبه می‌شود، هم در lifecycle setup و هم هنگام import fixture؛ نام فیلد استاندارد در کد هاردکد نشده است.

منبع جمع: فقط Timesheetهای submitted. با `lft/rgt` همهٔ فرزندان نیز حساب می‌شوند. یک SQL دارای GROUP BY مجموع input/output و هزینه و شمارش متمایز session/role را محاسبه می‌کند؛ مقدارهای خالی session/role شمرده نمی‌شوند. hookهای submit/cancel/trash روی Timesheet والد قرار دارند و Taskهای مربوط و همهٔ اجداد را به‌روز می‌کنند. trash پیش از حذف است، پس Timesheet جاری صریحاً کنار گذاشته می‌شود. فقط مقادیر واقعاً متفاوت نوشته می‌شوند.

`frappe.db.set_value` در 16.61 پارامتر `ignore_permissions` ندارد و خودش مجوز سند را بررسی نمی‌کند؛ `frappe.flags.ignore_permissions=True` به‌صورت محدود با بازگرداندن مقدار قبلی و `update_modified=False` استفاده می‌شود. کوئری‌های تجمیع N+1 ندارند؛ هر Task تغییریافته یک UPDATE دارد.

بازسازی کامل، از جمله پس از جابه‌جایی Task در درخت یا اصلاح مستقیم داده‌ها:

```bash
docker exec erp-dev-frappe bash -lc 'cd /home/frappe/frappe-bench && bench --site erp-dev.localhost execute smart_org.rollup.recompute_all'
docker exec erp-dev-frappe bash -lc 'cd /home/frappe/frappe-bench && bench --site erp-dev.localhost execute smart_org.tenant.apply'
```

## Tenant و تفاوت‌های لازم با سایت خالی

- `tenant.apply(companies=True, bots=True, activity_types=True)` فقط رکوردهای غایب را می‌سازد؛ موجودها را تغییر نمی‌دهد. after_install/after_migrate آن را فراخوانی می‌کنند؛ hooks.fixtures فقط Custom Field است.
- نقش‌ها projection شامل code/label از `docs/core/ops/ledger/roles.json` هستند؛ در `smart_org/data/roles.json` بسته‌بندی شده‌اند تا bench به مسیر میزبان وابسته نباشد. فعلاً ۱۹ نقش؛ هنگام تغییر منبع، همین projection بازتولید و sync شود.
- شرکت مادر «آتیلیس»/ATL باید `is_group=1` باشد؛ «شبک»/SHB، «یوزیفای»/UZF و «آوین»/AVN فرزند آن‌اند. همگی Iran/IRR. ورودی CoA برابر Standard Template است؛ ERPNext برای شرکت مادر Standard می‌سازد و برای فرزندان خودکار Existing Company=آتیلیس را اعمال می‌کند.
- نخستین ساخت شرکت به‌دلیل نبود `Warehouse Type: Transit` شکست خورد؛ اکنون این رکورد استاندارد به‌صورت idempotent پیش‌نیاز ساخت شرکت‌هاست. Country Iran و Currency IRR از قبل موجود بودند.
- Employee meta، جنسیت Link→Gender و تاریخ تولد Date را اجباری می‌کند. Genderهای سایت خالی بودند؛ یک رکورد استاندارد `Not Applicable` برای ربات‌ها ساخته شد. تاریخ تولد مصنوعی `2000-01-01`، تاریخ شروع `2026-11-26` و naming_series از اولین گزینهٔ مجاز meta (`HR-EMP-`) تعیین شدند. این تاریخ تولد دادهٔ انسانی نیست.
- هر ربات با `user_id` به Employee وصل است؛ User دارای نقش استاندارد Employee است چون Frappe نوع System User را از `desk_access` نقش‌ها تعیین می‌کند. خوشامدگویی خاموش و `create_user_permission=0` است. Designation هر نقش `ربات <CODE>` است.
- Activity Type در 16.61 فقط activity_type/costing_rate/billing_rate/disabled دارد و گزینهٔ billable ندارد. «انتظار مشتری» با billing_rate=0 ساخته می‌شود. طبق اصلاح مدیر، hookِ validate روی Timesheet Detail مقدار is_billable را صفر و مبلغ‌های محاسبه‌شده را پاک می‌کند؛ سایر Activity Typeها دست‌نخورده‌اند. چون save والد به‌صورت خودکار validate فرزند را dispatch نمی‌کند، before_validate/validate والد هم helper را اجرا می‌کنند؛ قبل از محاسبهٔ جمع صورتحساب.
- importer استاندارد Frappe fixtureها را با force بازوارد می‌کند. creation/modified ثابت در fixture و محاسبهٔ anchor هنگام before_insert، وضعیت ذخیره‌شده را بین migrateها ثابت نگه می‌دارند؛ سنجش idempotence هش تمام ستون‌های رکوردهای مرتبط را مقایسه می‌کند، نه صرفاً تعداد آن‌ها.

## سنجش

`tests/acceptance.py` فقط روی سایت dev اجرا می‌شود و دو Task و دو Timesheet نمونه نگه می‌دارد؛ سنجش‌های اضافی را rollback می‌کند. اجرای نخست:

```bash
docker exec erp-dev-frappe bash -lc 'cd /home/frappe/frappe-bench && bench --site erp-dev.localhost execute "exec(open(\"/home/frappe/frappe-bench/apps/smart_org/tests/acceptance.py\").read(), {})"'
```

`tests/idempotence.py` یک بار با `SMO_VERIFY_MODE=save` و بار دیگر بعد از migrate بدون آن اجرا می‌شود؛ هر بار خود tenant.apply نیز باید صفر ایجاد/تغییر داشته باشد. خروجی واقعی و شناسهٔ نمونه‌ها در `ACCEPTANCE.md` ثبت می‌شود. هیچ تستی به prod یا erp-lab وصل نمی‌شود.

## Rollback

پیش از rollback از سایت backup بگیرید. حذف اپ با `bench --site erp-dev.localhost uninstall-app smart_org` hookها را غیرفعال می‌کند؛ چون اپ DocType ندارد، حذف اپ به‌معنای پاک‌شدن tenant و Custom Fieldها نیست. Company/User/Employee/Designation/Activity Typeها را برای حفظ تاریخچه نگه دارید؛ حذف صریح Custom Fieldهای نام‌برده در hooks فقط پس از خروجی گرفتن از داده‌های AI انجام شود. حذف نمونه‌های submitted ابتدا cancel لازم دارد. rollback در این کارت اجرا نشده است.
