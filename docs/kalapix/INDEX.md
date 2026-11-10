# KalaPix — فهرست مستندات

## 📖 شروع سریع

- **معرفی و tech stack؟** → [`README.md`](./README.md)
- **الان کجا هستیم و کار بعدی چیست؟** → [`ROADMAP.md`](./ROADMAP.md)
- **چرا این معماری؟ تصمیمات؟** → [`MIGRATION_PLAN.md`](./MIGRATION_PLAN.md)
- **چه چیزی ساخته شده؟ (جزئیات فنی)** → [`CHANGELOG.md`](./CHANGELOG.md)
- **Prisma migrations** → [`../core/DATABASE_MIGRATIONS.md`](../core/DATABASE_MIGRATIONS.md)
- **بک‌لاگ مدیریت محصول و سئو (فیچر جدید، هنوز پیاده‌سازی نشده)** → [`PRODUCT_SEO_BACKLOG.md`](./PRODUCT_SEO_BACKLOG.md)
- **چه تصمیمی منتظر سعید است؟** → [`DECISIONS_PENDING.md`](./DECISIONS_PENDING.md)
- **سه تست پذیرش باقی‌مانده چطور اجرا شوند؟** → [`ACCEPTANCE_TESTS.md`](./ACCEPTANCE_TESTS.md)
- **چطور نرخ کالاهای دارای تصویر را بالا ببریم؟** → [`IMAGE_COVERAGE_STRATEGY.md`](./IMAGE_COVERAGE_STRATEGY.md)
- **موتور کشف دامنه چرا برتینا شد و چه نتیجه‌ای داد؟** → [`DECISION_GOOGLE_SEARCH.md`](./DECISION_GOOGLE_SEARCH.md) + [`DOMAIN_LIST_PILOT_REPORT.md`](./DOMAIN_LIST_PILOT_REPORT.md)
- **منشی تصویر کالای بی‌تصویر را از کجا بارگذاری کند؟** → [`OPERATOR_GUIDE.md`](./OPERATOR_GUIDE.md)

## 📁 ساختار مستندات

| فایل | توضیح |
|---|---|
| [`README.md`](./README.md) | معرفی، tech stack، شروع سریع، جدول وضعیت فازها |
| [`ROADMAP.md`](./ROADMAP.md) | وضعیت هر فاز: تکمیل‌شده، در جریان، بعدی |
| [`MIGRATION_PLAN.md`](./MIGRATION_PLAN.md) | پلن کامل مهاجرت — معماری، نگاشت ماژول‌ها، پاک‌سازی اسکیما، ریسک‌ها |
| [`CHANGELOG.md`](./CHANGELOG.md) | تاریخچهٔ تغییرات با جزئیات فنی هر فاز |
| [`DECISIONS_PENDING.md`](./DECISIONS_PENDING.md) | سه تصمیم غیرفنی باز: ۴۳ گیگ بایگانی، پورت ۳۰۱۸، `ENABLE_KALAPIX_WATCHERS` |
| [`ACCEPTANCE_TESTS.md`](./ACCEPTANCE_TESTS.md) | طرح سه تست پذیرش فاز ۵/۶/۷ + snapshot fixture — پیش‌شرط، دستور، معیار عددی، rollback |
| [`IMAGE_COVERAGE_STRATEGY.md`](./IMAGE_COVERAGE_STRATEGY.md) | پوشش واقعی تصویر، گلوگاه فهرست دامنه‌ها، طرح کشف خودکار دامنه‌های ووکامرسی، و مسیر کالاهای بین‌المللی |
| [`DECISION_GOOGLE_SEARCH.md`](./DECISION_GOOGLE_SEARCH.md) | تصمیم کنارگذاشتن گوگل به نفع برتینا + به‌روزرسانی با نتیجهٔ اجرای واقعی (۴۰۳ برتینا، رد شدن OFF و ترب) |
| [`DOMAIN_LIST_PILOT_REPORT.md`](./DOMAIN_LIST_PILOT_REPORT.md) | پایلوت «فهرست دامنه به‌جای جست‌وجو»: رجیستری ۹→۱۱۳ ردیف، نرخ برخورد ۳۰٪ روی ۱۰۰ بارکد بدون هیچ جست‌وجویی |
| [`OPERATOR_GUIDE.md`](./OPERATOR_GUIDE.md) | راهنمای قدم‌به‌قدم منشی برای `/missing-images` + شکاف‌های باز (منو، «بعداً»، ارسال به ووکامرس) |
| [`CATEGORIZATION_PLAN.md`](./CATEGORIZATION_PLAN.md) | پلن ادامه‌ی دسته‌بندی محصولات — روی اطلس، بعد از حذف کالاپیکس پایتون |
| [`deployment/ONPREM.md`](./deployment/ONPREM.md) | دیپلوی روی سرور on-prem تعاونی — سرویس‌ها، پورت‌ها، قیدهای امنیتی |
| [`deployment/PROD_VERIFY_FORGE.md`](./deployment/PROD_VERIFY_FORGE.md) | راستی‌آزمایی پروداکشن روی forge — توپولوژی، سنجه‌های اندازه‌گیری‌شده، تنگناهایی که خود راستی‌آزمایی کشف کرد |
| [`PHASE0_PROMPT.md`](./PHASE0_PROMPT.md) | پرامپت راه‌اندازی فاز ۰ (مرجع) |
| [`PRODUCT_SEO_BACKLOG.md`](./PRODUCT_SEO_BACKLOG.md) | بک‌لاگ فیچر جدید: نام‌گذاری یکدست/دسته‌بندی/سئو/ویژگی فیلترپذیر (مشخصات پیشنهادی، بدون کد) |

---

**آخرین به‌روزرسانی:** ۱۴۰۵/۰۷/۰۷
