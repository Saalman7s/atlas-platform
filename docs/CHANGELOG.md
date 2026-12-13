# Changelog

All notable changes to the Atlas Platform project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.1](https://github.com/Saalman7s/atlas-platform/compare/v0.1.0...v0.1.1) (2026-12-13)


### Features

* **aatilis-panel:** organicjavaneh category landings + homepage categories draft (AAT-M4) ([5d8a0dc](https://github.com/Saalman7s/atlas-platform/commit/5d8a0dc4f7fc76b1dc646fb5cb3c958726679531))
* **aatilis-panel:** organicjavaneh category tree, filter attributes and 301s applied (AAT-M4) ([ff81666](https://github.com/Saalman7s/atlas-platform/commit/ff81666a6d19e64273694f9fd064ef89a99d6c3d))
* **aatilis-panel:** organicjavaneh homepage Elementor draft (AAT-M4) ([a430b89](https://github.com/Saalman7s/atlas-platform/commit/a430b8982f7e9f4726eca50ccfc3dbb4fa826585))
* **aatilis-panel:** wp-rest CLI with encrypted application-password store; organicjavaneh auth survey (AAT-M4) ([4b75b55](https://github.com/Saalman7s/atlas-platform/commit/4b75b556027aa334444e038513c554633c1b8412))
* **ai-print-api:** claude-runner quota exhaustion + station cooldown (previously uncommitted) ([d79bc06](https://github.com/Saalman7s/atlas-platform/commit/d79bc06739e80c878dd24c0673e67cd3a88af205))
* **ai-print-api:** ollama adapter — per-station base URL + Bearer (SMO-M57) ([94bedaf](https://github.com/Saalman7s/atlas-platform/commit/94bedaf5e4ba9cd06e65e915feea3fc142634791))
* **barname:** seed ActivityLog rows + wire logActivity into dispatch/import routes (BRB-M7) ([b616804](https://github.com/Saalman7s/atlas-platform/commit/b616804c7077d1355bcd1507f50239c0a21d5787))
* **bazaar:** اسکیما — اسنپ‌شات گروه کالا روی قلم فروش، خرید و مرجوعی — کارت ۲۸ ([ea2956d](https://github.com/Saalman7s/atlas-platform/commit/ea2956d13bac16a1bb1e74b21bab092ca407083e))
* **bazaar:** اسکیما — جدول پارتی/سریال و ارجاع پارتی روی هفت سند — کارت ۰۵ ([ab10e52](https://github.com/Saalman7s/atlas-platform/commit/ab10e52879d0b91af659d875cc2d46713a198b30))
* **bazaar:** اسکیما — جدول واحد به‌ازای سازمان و مهاجرت برچسب‌های واحد — کارت ۰۳ ([0a69313](https://github.com/Saalman7s/atlas-platform/commit/0a6931320442d8ac1f8d58e21e39451295da1d94))
* **bazaar:** اسکیما — درخت گروه کالا با path/depth و ستون‌های ارثی — کارت ۰۱ ([f05256f](https://github.com/Saalman7s/atlas-platform/commit/f05256fea30432805e9d1bb157ba1ad28d3f2bea))
* **bazaar:** اسکیما — ستون‌های اطلاعات پایهٔ کالا و برند و چهار تنظیم سازمان — کارت ۰۴ ([c9f0aa9](https://github.com/Saalman7s/atlas-platform/commit/c9f0aa95b19a2a440affd205c617d8aaa7faa36d))
* **bazaar:** اطلاعات پایه — واحدهای اندازه‌گیری (سیستمی قفل) و برند کامل — کارت ۱۵ ([9f921fe](https://github.com/Saalman7s/atlas-platform/commit/9f921fec446ac6998c26d58f5922bb08147e36d5))
* **bazaar:** انبار — شمارش و دفتر مغایرت به‌ازای پارتی — کارت ۲۲ (بخش ۱: هسته) ([3ccd5b9](https://github.com/Saalman7s/atlas-platform/commit/3ccd5b9e2726db0f3bce9da53f94d75ae35c2be8))
* **bazaar:** انبار — عملیات تقسیم پارتی نامعلوم — کارت ۲۲ (بخش ۲: Q34) ([fe53452](https://github.com/Saalman7s/atlas-platform/commit/fe53452f36b0c50b8829e4d795d2e5412c8e5d22))
* **bazaar:** انتخاب‌گر گروه کالا فقط برگ‌های فعال، با مسیر کامل — کارت ۱۳ ([33bb9d8](https://github.com/Saalman7s/atlas-platform/commit/33bb9d8d679b083fe1b2e58d423620218f741819))
* **bazaar:** برگهٔ تقسیم پارتی نامعلوم به نقطهٔ پایانی کارت ۲۲ وصل شد — کارت ۲۴ ([76d4f1a](https://github.com/Saalman7s/atlas-platform/commit/76d4f1a4fc128ba6e44e947d4564cf290c9c3cb2))
* **bazaar:** تصویر کالا — اتصال @atlas/s3، مسیر بارگذاری/سرو و فیلد تصویر — کارت ۱۴ ([e68a539](https://github.com/Saalman7s/atlas-platform/commit/e68a539490030cee6bb0b61f90b5b3c32b3b1a72))
* **bazaar:** تنظیمات — کلید ردیابی، سریال اجباری، روز هشدار انقضا و گروه افزودن سریع — کارت ۱۷ ([900ee5b](https://github.com/Saalman7s/atlas-platform/commit/900ee5bbb457c45bf9a16046b7cc39f6aef81fe0))
* **bazaar:** رابط کاربری — API پارتی، نزدیک انقضا، روشن‌کردن ردیابی و سریال ناتمام — کارت ۲۴ ([dd5c2c9](https://github.com/Saalman7s/atlas-platform/commit/dd5c2c9b82adbaa14b8259c9e203a2595df6aede))
* **bazaar:** رابط کاربری — صفحهٔ درخت گروه کالا، جابه‌جایی و صفحهٔ تأیید با شمارش — کارت ۱۱ ([23cb72d](https://github.com/Saalman7s/atlas-platform/commit/23cb72d5ce8e707c0e2f1f61353f5560c3268a86))
* **bazaar:** رابط کاربری — صفحه‌های پارتی، نزدیک انقضا، تقسیم پارتی نامعلوم و سریال‌های ناتمام — کارت ۲۴ ([f2be6e4](https://github.com/Saalman7s/atlas-platform/commit/f2be6e470431f561e26e0faac32791950ecdeb9f))
* **bazaar:** رابط کاربری — فیلدهای اطلاعات پایه در فرم کالا و نشان‌های فهرست — کارت ۱۳ ([a487fb0](https://github.com/Saalman7s/atlas-platform/commit/a487fb02bd5c4b0cdda3fd149988265701557c83))
* **bazaar:** کد عبور مدیریت — اسکیما، سیاست PIN و تعیین/تغییر در پروفایل — کارت ۳۰ ([c74f620](https://github.com/Saalman7s/atlas-platform/commit/c74f6206ae365dcd03e63e4b377ffc12fc037778))
* **bazaar:** کد عبور مدیریت — تأیید، قفل ۱۵ دقیقه و مجوز یک‌بارمصرف — کارت ۳۱ ([cd43349](https://github.com/Saalman7s/atlas-platform/commit/cd43349cfe06a0f1ba5d3b57c51c119e30407bba))
* **bazaar:** مرجوعی — بازگشت خودکار به پارتی قلم اصلی — کارت ۲۱ ([cf1af0a](https://github.com/Saalman7s/atlas-platform/commit/cf1af0a99f30ddcbc1eb68e7e00659e45c5b8fb8))
* **bazaar:** منوی کناری — سه سرگروه کرکره‌ای — کارت ۲۶ ([e4d8126](https://github.com/Saalman7s/atlas-platform/commit/e4d812613f68f023d98c397df358e76ef1a0c061))
* **bazaar:** منوی کناری — نام چهار منو (S5) ([da913f0](https://github.com/Saalman7s/atlas-platform/commit/da913f03bbd9569976d7836c636a72ef41aab66f))
* **bazaar:** مهاجرت یک‌باره — گروه برگ، زیرگروه «— عمومی» و انتقال کالاها — کارت ۰۲ ([d04dcf1](https://github.com/Saalman7s/atlas-platform/commit/d04dcf166ba987b1e356b0055b65d4b72df4bc32))
* **bazaar:** هسته — API کالا: فیلدهای اطلاعات پایه، کد دستی، قاعدهٔ برگ و نوع کالا/خدمت — کارت ۱۲ ([0f5f8a5](https://github.com/Saalman7s/atlas-platform/commit/0f5f8a50e81a311a0a6d7145c8147e2f2363a3e9))
* **bazaar:** هسته — API گروه کالا: درخت، جابه‌جایی زیرشاخه، غیرفعال و قاعدهٔ برگ — کارت ۱۰ ([c872f83](https://github.com/Saalman7s/atlas-platform/commit/c872f83ba535bad23e72f56c070f2b2b6fd4324c))
* **bazaar:** هسته — ابزار درخت و تابع واحد ارث‌بری تنظیمات گروه — کارت ۰۶ ([6ae355c](https://github.com/Saalman7s/atlas-platform/commit/6ae355c251ce258c6ab4ba04d2630ce7d0d4854b))
* **bazaar:** هسته — انتخاب FEFO، دسته‌بندی انقضا و شمارهٔ خودکار پارتی — کارت ۰۹ ([0f600ed](https://github.com/Saalman7s/atlas-platform/commit/0f600edcd17f1effefd05227efd2f0a07d8b453d))
* **bazaar:** هسته — بُعد پارتی روی دفتر حرکت انبار و بازسازی موجودی پارتی — کارت ۱۸ ([d145fde](https://github.com/Saalman7s/atlas-platform/commit/d145fde8fcb17fe542dd00be5afa2e66139758e5))
* **bazaar:** هسته — تولید SKU و بارکد محلی از نزدیک‌ترین گروه کددار + کد دستی کالا — کارت ۰۷ ([5247314](https://github.com/Saalman7s/atlas-platform/commit/52473140051d590f9dee254f6cc17d4843fe292e))
* **bazaar:** هسته — دامنهٔ زیرشاخه برای کمپین قیمت و سرجمع گزارش بر پایهٔ path — کارت ۱۶ ([bc9991b](https://github.com/Saalman7s/atlas-platform/commit/bc9991b5a5e8869c1bc541830697f54d37808c6b))
* **bazaar:** هسته — نقشهٔ واحد سازمان و توابع واحد نقشه‌آگاه (سازگار با گذشته) — کارت ۰۸ ([c18abd1](https://github.com/Saalman7s/atlas-platform/commit/c18abd197e2af75f1f27af8bb0950f4ec8ac48c0))
* **bonyad-roshd:** add foundation app skeleton ([3b6f5d9](https://github.com/Saalman7s/atlas-platform/commit/3b6f5d9b0cb3c846b6145fa722dab503b9bf4521))
* **bonyad-roshd:** add mobile navigation and member page ([729810d](https://github.com/Saalman7s/atlas-platform/commit/729810dc96589d89d24ad55e39a5aeff61a882f4))
* **bonyad-roshd:** add roshdaneh plus module on mizban shell ([905b349](https://github.com/Saalman7s/atlas-platform/commit/905b349901f73a0304ccb0b040a24574e7463639))
* **bonyad-roshd:** add staged registration flow ([c841de1](https://github.com/Saalman7s/atlas-platform/commit/c841de149035d1138f44652fc04db82b261ee3ce))
* **bonyad-roshd:** add standalone hosting module shell ([254cad3](https://github.com/Saalman7s/atlas-platform/commit/254cad34f95187073ba4471b640de2d30ff553ae))
* **bonyad-roshd:** add verified signup and optional avatar ([3bd2dce](https://github.com/Saalman7s/atlas-platform/commit/3bd2dcef50569217f013ccb107f4884b175ab61a))
* **bonyad-roshd:** allow password login by mobile ([60a728a](https://github.com/Saalman7s/atlas-platform/commit/60a728a2037f91a839abec46c6b46846c74761dd))
* **bonyad-roshd:** complete hosting membership experience ([ddbc32e](https://github.com/Saalman7s/atlas-platform/commit/ddbc32efd5e10b104bec575a467cc0c4404abaf3))
* **bonyad-roshd:** port complete hosting module ([5ad639d](https://github.com/Saalman7s/atlas-platform/commit/5ad639d138ea7285c168709565fc444af3ef04f2))
* **bonyad-roshd:** port shared hosting module ([e047580](https://github.com/Saalman7s/atlas-platform/commit/e04758055e5bdb395466289d07ce117156b59870))
* **bonyad-roshd:** replace roshdaneh+ tracks/clubs with personal growth dashboard ([4bfb3a6](https://github.com/Saalman7s/atlas-platform/commit/4bfb3a66d9ccbeaa96c4c076c672ff178d057098))
* **bonyad-roshd:** route login and reset password by mobile ([bc007db](https://github.com/Saalman7s/atlas-platform/commit/bc007dbfd8efb28a1ee5617370afb84b4023e829))
* **bonyad-roshd:** securely collect identity documents ([ff4e9d9](https://github.com/Saalman7s/atlas-platform/commit/ff4e9d9330f0851bea3c245b2fe1aad5ee488ebb))
* **bonyad-roshd:** send registration OTP through Bale ([f8a3fde](https://github.com/Saalman7s/atlas-platform/commit/f8a3fde6f9ce2de1770e6b96d98378aeb6c8bebd))
* **bonyad-roshd:** unify phone sign-in and signup ([b1b1e67](https://github.com/Saalman7s/atlas-platform/commit/b1b1e6780cb81b4f4757e70847c5b19e94c5de44))
* **ci:** ci.yml روی runner ی forge + known-failures (CORE-M99 کارت ۰۵) ([c21b319](https://github.com/Saalman7s/atlas-platform/commit/c21b319e267325c21cc7d9023a8266e5f484b395))
* **core:** @atlas/erpnext REST client with typed errors, timeout and GET retry (SMO-M41 card 3) ([d19e82e](https://github.com/Saalman7s/atlas-platform/commit/d19e82e1c19ab85da78110693a04f65ca8aac671))
* **deploy:** deploy-app.sh ی عمومی با rollback و بکاپ (CORE-M95 کارت ۰۶) ([4194b05](https://github.com/Saalman7s/atlas-platform/commit/4194b053636b71485511617a963502260739a1b0))
* **deploy:** restricted --ops mode in atlas-deploy-ci for tech01 (CORE-M107) ([a3b3aec](https://github.com/Saalman7s/atlas-platform/commit/a3b3aecef18f368e500efb7d278081f960f9abb9))
* **deploy:** کلید deploy ی CI با command= محدود (CORE-M98 پیوست ۲ بند ۴) ([3f11f99](https://github.com/Saalman7s/atlas-platform/commit/3f11f994b0bb3deaabd8c55d684b46a791693bd8))
* **erpnext:** atlas_app Custom Field + deterministic open-items extraction (SMO-M60 card 18) ([2dc0ccc](https://github.com/Saalman7s/atlas-platform/commit/2dc0cccba4ff2226e57b59b8e5ed5a71727d6cd8))
* **erpnext:** idempotent Atlas task importer, fix selftest count (SMO-M60 card 18b) ([3ce2ed6](https://github.com/Saalman7s/atlas-platform/commit/3ce2ed657b65746fd649c0c7cde998409722eac1))
* **erpnext:** lab-seed — داده‌ی دموی فارسی erp-lab (SMO-M68) ([12b62cf](https://github.com/Saalman7s/atlas-platform/commit/12b62cf24b5f9769dc00c4145124d1c448e58147))
* **etebar:** balance-sheet growth card visible to all members (ETB-M24) ([918f53c](https://github.com/Saalman7s/atlas-platform/commit/918f53cc31491e313ebf2995a8612c8c168d3c01))
* **etebar:** ETB-M28 card 01 — SmsSetting/SmsCampaign/SmsCampaignRecipient schema + migration ([656641a](https://github.com/Saalman7s/atlas-platform/commit/656641af2007901a22a56659634c29d93f0c0c11))
* **etebar:** ETB-M28 card 02 — sendVerify honours devMode; ETEBAR_SMS_ENC_KEY plumbing ([1007ea7](https://github.com/Saalman7s/atlas-platform/commit/1007ea76279a50c5f09839b9176034cdd9342295))
* **etebar:** ETB-M28 card 03 — SMS secret crypto, purpose catalogue, zod, resolution order ([de22072](https://github.com/Saalman7s/atlas-platform/commit/de2207281055d9af933b45aee71eef935fea8f18))
* **etebar:** ETB-M28 card 05 — SMS settings tab (admin, write-only key, source display) ([51925d8](https://github.com/Saalman7s/atlas-platform/commit/51925d8a33e81f1cb3e23389047564d27e677004))
* **etebar:** ETB-M28 card 06 — recipient resolution, chunked send engine, campaign API ([3a26d67](https://github.com/Saalman7s/atlas-platform/commit/3a26d67f8e3e928fa3ccb552a61babd93039232c))
* **etebar:** ETB-M28 card 07 — SMS campaign pages (list, new picker+progress, detail) ([f0ff6e3](https://github.com/Saalman7s/atlas-platform/commit/f0ff6e31efff75c5f52d8013853dae30dcf6b849))
* **etebar:** lock self-service after 3 failed Sabt-e-Ahval attempts (ETB-M24) ([aa8e9bc](https://github.com/Saalman7s/atlas-platform/commit/aa8e9bc07d23dfe06003d248e3ed0d1298ec1366))
* **etebar:** lock Shahkar/Sabt-e-Ahval fields independently, admin force re-verify + sabt lock reset (ETB-M24) ([90479e2](https://github.com/Saalman7s/atlas-platform/commit/90479e2625bf62833eea9c985bdb66a6a63c2b20))
* **kalapix:** restrict /missing-images list+count to wpProductId&gt;0 (KPX-M14 card 40) ([f2b81fa](https://github.com/Saalman7s/atlas-platform/commit/f2b81fafaa5856d001a7b33d0c970eefdab030c0))
* **ledger:** نقش PMT — دفتر مدیریت پروژه‌ی tech01 ([690fc7d](https://github.com/Saalman7s/atlas-platform/commit/690fc7d6b0f101ff59696666ab6a9d1ed86cc972))
* **messenger:** Bale bot client for login codes; drop Safir (SMO-M53 fixes card 6) ([76aff41](https://github.com/Saalman7s/atlas-platform/commit/76aff4186571c0fd3d9b26f753b7de61d60557ed))
* **messenger:** Rubika bot provider (SMO-M55 fixes card 11) ([c2172f5](https://github.com/Saalman7s/atlas-platform/commit/c2172f546d7f1d1cd7f9c8e6d4cf97ab4ad3602e))
* **ops:** ledger ⇄ ERP — claim --task / add-session comments, task-find (SMO-M60 card 19) ([3bf99de](https://github.com/Saalman7s/atlas-platform/commit/3bf99de13d48fb31fca74a0658a45ffb77b8c686))
* **ops:** ledger add-session ⇒ ERP Timesheet on linked Task (SMO-M63 card 21) ([6933ea2](https://github.com/Saalman7s/atlas-platform/commit/6933ea23b153dbe564b0b6d1011b9ce46657fbec))
* **session-console:** honor optional preferred station in successor spawn ([0994c1b](https://github.com/Saalman7s/atlas-platform/commit/0994c1b6d74df9aa1140ceb3583fc5441d107f78))
* **session-console:** ایستگاه ollama-gpu1 روی پنل سازمان هوشمند + ابزارهای AI و flows تست بازار ([45f4bec](https://github.com/Saalman7s/atlas-platform/commit/45f4bec276c8ba0a60bd551d2bb37f24adc67183))
* **smart-org:** 30-day meeting audio retention (SMO-M53 card 10a) ([af131fb](https://github.com/Saalman7s/atlas-platform/commit/af131fb463f3ebbe51569e498093e429b5c7b16f))
* **smart-org:** account profile, settings and navigation from Shaback (SMO-M56 fixes card 17) ([c728bf9](https://github.com/Saalman7s/atlas-platform/commit/c728bf9bfea935d3b72342b9d98c1bb0f0ef2a89))
* **smart-org:** account profile, settings and navigation from Shaback (SMO-M56 fixes card 17) (part 2) ([b72ae8e](https://github.com/Saalman7s/atlas-platform/commit/b72ae8e842a7b364966c6f3fd1553597fc723749))
* **smart-org:** account profile, settings and navigation from Shaback (SMO-M56 fixes card 17) (part 3) ([6cd3fe0](https://github.com/Saalman7s/atlas-platform/commit/6cd3fe010cb3b4d33f8c551754be17109f3b2fa9))
* **smart-org:** account security and messenger pages from Shaback (SMO-M56 fixes card 15) ([e8b6387](https://github.com/Saalman7s/atlas-platform/commit/e8b6387e60d4220b5791e6b86d0989a97ed86f55))
* **smart-org:** add independent Codex NInfer console stations ([816c2ae](https://github.com/Saalman7s/atlas-platform/commit/816c2aeae99bc4b5fd727a0a44f615e2056b2495))
* **smart-org:** AsyncCombobox for customer, parent-task, assignee, activity-type, project+task pickers (SMO-M60 card 15) ([5b48315](https://github.com/Saalman7s/atlas-platform/commit/5b48315096bd399f10ac34507e2710342ec7b48d))
* **smart-org:** AsyncCombobox UI + PM lookup API (SMO-M60 card 14) ([4c1decc](https://github.com/Saalman7s/atlas-platform/commit/4c1decca521ff937c2802e247250fc436c22e63f))
* **smart-org:** auto-submit OTP on sixth digit (SMO-M53 fixes card 3) ([5f744bf](https://github.com/Saalman7s/atlas-platform/commit/5f744bf26c33e150441b3e66ff04cf1c751540a6))
* **smart-org:** dev fixture MEMBER+pmManager login for PM tests (SMO-M63 card 20b) ([515b707](https://github.com/Saalman7s/atlas-platform/commit/515b7074c7a49cedb244c7edc2ac1c937fdc81d1))
* **smart-org:** dev seed of real projects/tasks for ERP dev — 3019 «projects empty» was an empty ERP dev site (SMO-M59) ([095f249](https://github.com/Saalman7s/atlas-platform/commit/095f249c03bf12f10a6c509ec70f3f408d22b495))
* **smart-org:** dictation on PM task description (SMO-M53 card 10b) ([b50e23f](https://github.com/Saalman7s/atlas-platform/commit/b50e23fbf32a830689000c15a3c23f30cd0f9d33))
* **smart-org:** ERP Customer DocPerm, customers page, pmManager in session, adopt-erp-projects (SMO-M60 card 16) ([e19302f](https://github.com/Saalman7s/atlas-platform/commit/e19302fd37bc24aa30ba67cc6213aa577db4cc29))
* **smart-org:** ERPNext user provisioning per membership (SMO-M42 card 5) ([416f1ef](https://github.com/Saalman7s/atlas-platform/commit/416f1ef6d51554242564f0cb1082f26364b9261b))
* **smart-org:** ERPNext webhook receiver with HMAC and task notifications (SMO-M42 card 9) ([d7cee2a](https://github.com/Saalman7s/atlas-platform/commit/d7cee2a62c877c6e803a14d51be040ff00503e9b))
* **smart-org:** GapCode station — session-console, claude-runner backend, usage collector (previously uncommitted) ([698eccd](https://github.com/Saalman7s/atlas-platform/commit/698eccdcc65c2e3355b55cf1774a188fe82a6ceb))
* **smart-org:** land on dashboard; per-section secondary sidebar (SMO-M53 fixes card 2) ([8a83881](https://github.com/Saalman7s/atlas-platform/commit/8a838814a047d26ec9aa160aff42ec8ce3a48852))
* **smart-org:** live meeting and class assistant UI (SMO-M49 card 5) ([1b6e02a](https://github.com/Saalman7s/atlas-platform/commit/1b6e02a122e157b88fb60204cfd2adc7283f7fe5))
* **smart-org:** login code delivery chain Safir→Bale bot→Rubika→SMS (SMO-M55 fixes card 8a) ([3d2d18c](https://github.com/Saalman7s/atlas-platform/commit/3d2d18ca9c5901dc207cbafe693308ce7297bcbc))
* **smart-org:** login shows code channel and optional Bale link (SMO-M55 fixes card 8b) ([48c7ca6](https://github.com/Saalman7s/atlas-platform/commit/48c7ca6885dece612d0a3b283e70b6a58ee78686))
* **smart-org:** meeting review — transcript player, class notes (SMO-M53 card 8b) ([450e007](https://github.com/Saalman7s/atlas-platform/commit/450e00733acb314792a93be1e07c73b8a3d7ca4d))
* **smart-org:** meeting review tabs — summary, items (SMO-M53 card 8a) ([6ad779c](https://github.com/Saalman7s/atlas-platform/commit/6ad779c07e226a6e9069bc5d4eeb549215ec52b2))
* **smart-org:** meetings live-assist core (lib/meetings) — SMO-M49 card 4, part 1 ([67471cd](https://github.com/Saalman7s/atlas-platform/commit/67471cd07c04a27ec150cf16becdc3bf44f7b4e8))
* **smart-org:** meetings routes and live chunk storage (SMO-M49 card 4) ([b441ba1](https://github.com/Saalman7s/atlas-platform/commit/b441ba1f10bad7eea90ebefeb0f8a03c094e1264))
* **smart-org:** Membership.pmManager — PM access separate from workspace role (SMO-M60 card 12) ([33b3a7b](https://github.com/Saalman7s/atlas-platform/commit/33b3a7b054caf2383ebfb5df0022700fe0b6f3c7))
* **smart-org:** messenger link tables and login-code channel (SMO-M53 fixes card 7) ([be63fd3](https://github.com/Saalman7s/atlas-platform/commit/be63fd3c7e73550e29cbc9c1d9434a2c4b7fb264))
* **smart-org:** messenger linking only after login, per-user login-code preference (SMO-M56 fixes card 14) ([3840e19](https://github.com/Saalman7s/atlas-platform/commit/3840e193954c94cb65314a4da6c06338a09e21cf))
* **smart-org:** messenger linking only after login, per-user login-code preference (SMO-M56 fixes card 14) (part 2) ([938040f](https://github.com/Saalman7s/atlas-platform/commit/938040ff5a154ab96011d2e7594eb84b20d38b7d))
* **smart-org:** optional Bale link, shared-bot-safe sync, and login/unlock routes (SMO-M55 fixes card 8a) ([7015732](https://github.com/Saalman7s/atlas-platform/commit/7015732b85f39f3be3dbc91139a94a4da5648f46))
* **smart-org:** optional station picker for new-manager spawn ([829c5da](https://github.com/Saalman7s/atlas-platform/commit/829c5da50b8291fe6da23d5d04fd9cd38c37615c))
* **smart-org:** PM projects pages and shared lib/pm layer (SMO-M42 card 6) ([05451fd](https://github.com/Saalman7s/atlas-platform/commit/05451fd863044467b46229d87c30310da3bfb6ca))
* **smart-org:** PM task data layer and /api/pm/tasks routes (SMO-M42 card 7) ([cdf3981](https://github.com/Saalman7s/atlas-platform/commit/cdf398145bf26bb558b5642493f22a9d1ef339aa))
* **smart-org:** PM task list, sheet and kanban views (SMO-M42 card 7) ([80945da](https://github.com/Saalman7s/atlas-platform/commit/80945da1f6c844a62899c55501a940e75f889b64))
* **smart-org:** PM timesheets and overview numbers (SMO-M42 card 8) ([b2b6dac](https://github.com/Saalman7s/atlas-platform/commit/b2b6dacbeb0995f4fff1ff0993e30ff7345ac61a))
* **smart-org:** post-meeting extraction — summary, decisions, tasks, questions (SMO-M49 card 7) ([f430e28](https://github.com/Saalman7s/atlas-platform/commit/f430e28e630b82c0bf2bd16f787f95e3aeac8218))
* **smart-org:** Prisma models for meeting assistant (SMO-M49 card 2) ([4443144](https://github.com/Saalman7s/atlas-platform/commit/444314484ef2063841853ed70fbb12e281a8b774))
* **smart-org:** provision-erp-users CLI + card 11 prod request package for CORE (SMO-M59) ([e17b39a](https://github.com/Saalman7s/atlas-platform/commit/e17b39a1a9d64a0946b9cbc5b7cf90e04b50214a))
* **smart-org:** real transcript-job queue, archive/upload presign routes (SMO-M49 card 6) ([c6a53a8](https://github.com/Saalman7s/atlas-platform/commit/c6a53a83ead8fa2cc8787753be0c40952da97c59))
* **smart-org:** role-filtered rail icons, «پروژه‌ها» slot 2, «مدیرها» slot 4 (SMO-M60) ([9d6a4d3](https://github.com/Saalman7s/atlas-platform/commit/9d6a4d3ccf48cdce1fcfb1c617d166e1b8f8b18e))
* **smart-org:** Rubika bot step in login-code chain (SMO-M55 fixes card 12) ([ca0838e](https://github.com/Saalman7s/atlas-platform/commit/ca0838e6cea6bbfb661bfd97ee975a1f00adc559))
* **smart-org:** Rubika bot step in login-code chain (SMO-M55 fixes card 12) (part 2) ([d7318dc](https://github.com/Saalman7s/atlas-platform/commit/d7318dc0a7fccc8560a2da4fc40e425d30e9d0c0))
* **smart-org:** Rubika bot step in login-code chain (SMO-M55 fixes card 12) (part 3) ([bcf617e](https://github.com/Saalman7s/atlas-platform/commit/bcf617ed8727d4e82bec8595086c886e0eb2fec3))
* **smart-org:** shared @atlas/voice dictation package for any panel input (SMO-M49 card 3) ([1d452db](https://github.com/Saalman7s/atlas-platform/commit/1d452db668549fd8a1b98c99321dd41bf88a5220))
* **smart-org:** wire 60s opus archive into live recorder (SMO-M53 card 6a) ([863d9c5](https://github.com/Saalman7s/atlas-platform/commit/863d9c57075c3eb950c2f45dee9c012898b7cb2c))
* **sms:** Bale Safir API v3 (api-access-key, bot_id) (SMO-M56 fixes card 13) ([7407cf6](https://github.com/Saalman7s/atlas-platform/commit/7407cf6c6787266ed0eab421e57378d76efb68bc))
* **sms:** Bale Safir OTP provider and bale→sms fallback chain (SMO-M53 fixes card 4) ([424d013](https://github.com/Saalman7s/atlas-platform/commit/424d01367a3ac9aba50bd21383ef4f24d51a0e75))
* **sms:** restore Bale Safir OTP provider (SMO-M55 fixes card 10) ([4517367](https://github.com/Saalman7s/atlas-platform/commit/4517367876388c8be0421d61a321695ca55d9b71))
* **transcriber:** batch second-pass jobs queue (POST/GET /jobs) (SMO-M49 card 6) ([94e4239](https://github.com/Saalman7s/atlas-platform/commit/94e42396843bf2c6311cb650d6d6644fc7e5a6c5))
* **transcriber:** expose live worker pid on /health + measurement driver (SMO-M49 card 1) ([e22b007](https://github.com/Saalman7s/atlas-platform/commit/e22b007bd160a2ca0eeb4719a936c640f26d0a76))
* **transcriber:** live sessions — streaming endpoints + checks (SMO-M49 card 1) ([d9566ff](https://github.com/Saalman7s/atlas-platform/commit/d9566ff1a0e30f0ed8167a3b6601dad71b4bd07f))
* **vakil-yar:** assistant chat sidebar — thread chatId, chat list panel, sidebar collapse (VKL-M11) ([96b8631](https://github.com/Saalman7s/atlas-platform/commit/96b8631bf8d9f691b4c5da057a5408226c0b6efb))
* **vakil-yar:** assistant chat UI follows smart-org chat — message frames, starter cards, pill composer, stop, tables (VKL-M10) ([952e4c3](https://github.com/Saalman7s/atlas-platform/commit/952e4c3185b8c0494f90448e57a7165c6388d847))
* **vakil-yar:** assistant creates tasks/court sessions from one sentence (confirm card) + voice dictation via @atlas/voice (VKL-M10) ([1e6f6f6](https://github.com/Saalman7s/atlas-platform/commit/1e6f6f6cc0289e3bd645aa8736863ad5579049d2))
* **vakil-yar:** assistant meetings default to a case-less task; link a case only when named explicitly (VKL-M11) ([095d337](https://github.com/Saalman7s/atlas-platform/commit/095d3372c7dc63b7a675118578672e5e75bf2903))
* **vakil-yar:** AssistantChat/AssistantMessage models for persisted assistant conversations (VKL-M11) ([764ad2e](https://github.com/Saalman7s/atlas-platform/commit/764ad2e6303b683777acda0a2c8c35ba36bb4098))
* **vakil-yar:** composer mic on the start (right) edge, sized like the send button (VKL-M11) ([6e1bed6](https://github.com/Saalman7s/atlas-platform/commit/6e1bed6544497d06266b1b2fc7ab03f261f05b59))
* **vakil-yar:** Metronic second sidebar column for assistant chats (VKL-M11) ([dc38af6](https://github.com/Saalman7s/atlas-platform/commit/dc38af6272c0fff26f9d12b64a0bb9ddfcfe770e))
* **vakil-yar:** persist assistant chat turns server-side; chats list/detail API (VKL-M11) ([c563a11](https://github.com/Saalman7s/atlas-platform/commit/c563a1160c7906b80ff10cb999098ec40041edf6))
* **vakil-yar:** smart assistant — Ollama-gateway chat over the office's cases + voice-note to minutes (VKL-M10) ([f6e3001](https://github.com/Saalman7s/atlas-platform/commit/f6e3001664d1ca9225e4c7c90cff4a73fdc80049))
* **vakil-yar:** VoiceInput wrapper — secure mic path identical to smart-org (VKL-M11) ([d36351b](https://github.com/Saalman7s/atlas-platform/commit/d36351b67964bfed1c6f897a2f465cf105bad0be))


### Bug Fixes

* **ai-print-api:** route 3 honours the app's picked Ollama model (SMO-M57) ([65592ce](https://github.com/Saalman7s/atlas-platform/commit/65592ce6ce2a1d00a827e3c60f10901a821fd984))
* **barname:** برچسب «خانه» در منوی پایین ← «پیشخوان» (BRB-M7) ([47f88e9](https://github.com/Saalman7s/atlas-platform/commit/47f88e9c49403f726a4472f5a378566e03cd3759))
* **barname:** بیرون‌زدن صفحه در موبایل — min-w-0 روی wrapper و اسکرول افقی جدول گزارش‌ها (BRB-M7) ([db52160](https://github.com/Saalman7s/atlas-platform/commit/db52160abec2a8e6a849cd93cd6365bf2a25af73))
* **barname:** دکمه‌ی «بارنامه جدید» در فهرست برای صادرکننده و پیوند فهرست پس از ثبت (BRB-M7) ([8a3cf1c](https://github.com/Saalman7s/atlas-platform/commit/8a3cf1c58a2c178536557943720925519760b2f7))
* **barname:** نشان بارنامه به‌جای نشان تعاونی گاز در favicon/PWA (BRB-M7) ([07e06c4](https://github.com/Saalman7s/atlas-platform/commit/07e06c4de5baab0e0e36016d9cf67d91f23fbb57))
* **bazaar:** eslint unused-var در category-form-sheet — کارت ۱۱ ([70d73bf](https://github.com/Saalman7s/atlas-platform/commit/70d73bf2fd33288fdaae4734dccdbf6a720fb45e))
* **bazaar:** moveSubtree type inference — کارت ۰۶/۱۰ ([2371b1a](https://github.com/Saalman7s/atlas-platform/commit/2371b1a5c97032861c78682c36ec33f338315fe8))
* **bazaar:** wave-1 call sites typecheck again — کارت ۲۷ ([f8f85ac](https://github.com/Saalman7s/atlas-platform/commit/f8f85ac6a516b3ac9138571b3f2d42108b284df1))
* **bazaar:** تست کارت ۲۱ — اصلاح User.password و Category.path با computeCategoryPath ([ceaa96f](https://github.com/Saalman7s/atlas-platform/commit/ceaa96fc67a396e40a74954d997dfaf7040cebcd))
* **bazaar:** گروه کالا — شمارش واقعی در انتقال و نمایش مقدار ارثی — کارت ۱۱ ([c022360](https://github.com/Saalman7s/atlas-platform/commit/c0223603dfde3539902e5ec8535c1d67c3d125f2))
* **bazaar:** ویرایش کالا ردیابی را بی‌صدا خاموش نمی‌کند + حذف org-flags — کارت ۳۲ ([3c0edf7](https://github.com/Saalman7s/atlas-platform/commit/3c0edf756df2780d61cc9bbdbd6ce7f355818b8e))
* **bonyad-roshd:** allow 127.0.0.1 in allowedDevOrigins for HMR websocket ([c39c499](https://github.com/Saalman7s/atlas-platform/commit/c39c499a5d8d20e2fadc79ef50d6285a37f353cc))
* **bonyad-roshd:** clean bootstrap docs and responsive css ([216f312](https://github.com/Saalman7s/atlas-platform/commit/216f312f1407a23e35bcf60200b29bbb4ef39a5b))
* **bonyad-roshd:** correct hosting module navigation ([f9ca90c](https://github.com/Saalman7s/atlas-platform/commit/f9ca90c5fec0e30c881bff6bf21707af0b1028c1))
* **bonyad-roshd:** diagnose account creation errors ([208e1e5](https://github.com/Saalman7s/atlas-platform/commit/208e1e5e834abacb75bdecf5feb18fc6ddddb807))
* **bonyad-roshd:** match roshdaneh plus sizes to the mizban dashboard ([ee9a48a](https://github.com/Saalman7s/atlas-platform/commit/ee9a48a2a3686e2fc9368e44feed52aa00091859))
* **bonyad-roshd:** refresh promoted admin session context ([8c2ab85](https://github.com/Saalman7s/atlas-platform/commit/8c2ab85239765a55cac34212919f02bb38bb2f9f))
* **bonyad-roshd:** render hosting dashboard shell ([334f74f](https://github.com/Saalman7s/atlas-platform/commit/334f74f8a4155ade15ee35392f2b57a81431fcfc))
* **ci:** add bazaar bake target, same shape as etebar (CORE-M107) ([5a3006d](https://github.com/Saalman7s/atlas-platform/commit/5a3006d8d70677e421c03e0a9944f00fdb4738e3))
* **ci:** minimumReleaseAge=0 در نصب CI — runflare با 402 metadata را می‌بندد (CORE-M107) ([8822212](https://github.com/Saalman7s/atlas-platform/commit/88222128489ed04fe7313c0dc5cce4a69ce91255))
* **ci:** آینه‌ی npm ی CI = Nexus ی دفتر از راه wg-office (CORE-M107) ([62f7312](https://github.com/Saalman7s/atlas-platform/commit/62f731208ddecf593aac8f0655b58a32f7b47bbe))
* **ci:** آینه‌ی npm ی CI = Verdaccio روی خود forge (ci-net 10.90.0.250)، minimum-release-age با env (CORE-M108) ([e917b3f](https://github.com/Saalman7s/atlas-platform/commit/e917b3f16b1fcfea9628a968a6726069f12c927b))
* **ci:** کش git ی forge برای checkout (فقط delta از WG)، موتورهای Prisma از .prisma-engines (CORE-M108) ([858de82](https://github.com/Saalman7s/atlas-platform/commit/858de82daeea9f2930fa5a15f35d3489501da6d3))
* **ci:** نصب روی forge از آینه‌ی runflare، pnpm با npm، --ignore-scripts (CORE-M107) ([7bc13ee](https://github.com/Saalman7s/atlas-platform/commit/7bc13eeebb2ee1dfe1578ccb86f8cc47af7b7980))
* **deploy:** compose_dir بی tilde برای deploy-ci (CORE-M99 بند ۴) ([76d3274](https://github.com/Saalman7s/atlas-platform/commit/76d32749248db0c37c0ffdebc2f488707fe1789c))
* **deploy:** compose_file/env_file/backup_dir در targets برای deploy-ci (CORE-M99 بند ۴) ([2210388](https://github.com/Saalman7s/atlas-platform/commit/2210388da91c11b5f2263bec2dbbb559cd341830))
* **deploy:** etebar/bazaar CI pipeline on LXC 201 tavoni (CORE-M107) ([eeb51d5](https://github.com/Saalman7s/atlas-platform/commit/eeb51d5bcb63c5bb211db524258257f8692b18bc))
* **deploy:** kalapix روی LXC 101 و auto_deploy طبق تصمیم ۴ (CORE-M95 کارت ۰۶ب) ([b096209](https://github.com/Saalman7s/atlas-platform/commit/b0962099f3a4e1160401b73425bc11cdefee3c73))
* **deploy:** rollback retags onto retag_to for hardcoded-tag composes (CORE-M107) ([2e2904f](https://github.com/Saalman7s/atlas-platform/commit/2e2904f53e9288ac61ebcb6e7f5ab0905d9bcf35))
* **erpnext:** Custom DocPerm uses `parent` field (not document_type), tested on dev (SMO-M60 card 16) ([5887fcd](https://github.com/Saalman7s/atlas-platform/commit/5887fcd0afb4c979dcb03748a07b548f982f5076))
* **erpnext:** lab-seed — company defaults, real account names, opening stock (SMO-M68) ([a38199d](https://github.com/Saalman7s/atlas-platform/commit/a38199d8097ffd79b42a848738488e9ce4827f25))
* **erpnext:** lab-seed — اجرای زنده‌ی setup/coa/tax/masters و کاربر tech01 روی erp-lab:8086 (SMO-M68) ([4d2192c](https://github.com/Saalman7s/atlas-platform/commit/4d2192cc20c333a1c73e39aedd82edab611b374f))
* **erpnext:** lab-seed create-user — خط دسترسی WG در فایل اعتبارنامه (SMO-M68) ([e802acd](https://github.com/Saalman7s/atlas-platform/commit/e802acd0fa27048435a53437aa96a1cf3f3555e9))
* **etebar:** correct Jalali→Gregorian conversion for years 1309 & 1342 in JalaliDatePicker (ETB-M24) ([c356158](https://github.com/Saalman7s/atlas-platform/commit/c356158aa6f54e379fde6eee75ea87dc631faf73))
* **etebar:** ETB-M28 — fix spec TS type for no-sendVerify provider case ([76337ff](https://github.com/Saalman7s/atlas-platform/commit/76337ffb274fe6aa7974b07fbeac49f8c8cede05))
* **etebar:** ETB-M28 — move metadata out of client page ([552f771](https://github.com/Saalman7s/atlas-platform/commit/552f771e8348508c98bb6fa10eba86e189c0f2e0))
* **etebar:** ETB-M28 — restore dev OTP console log in sendOTPSMS ([823df3b](https://github.com/Saalman7s/atlas-platform/commit/823df3b45ca82a68eaab2e57b5665b861d94f3a0))
* **etebar:** ETB-M28 — role guard on sms pages, selection-aware recipient count ([ba63740](https://github.com/Saalman7s/atlas-platform/commit/ba6374086549ad160894c7f1ab5bb45c2aa151f7))
* **etebar:** ETB-M28 — step-1 recipient count follows ticked rows ([8bb67b2](https://github.com/Saalman7s/atlas-platform/commit/8bb67b252bdd495dfd6d4ba1c60c6602a737238a))
* **etebar:** fix grid overlap on personnel detail page (ETB-M24) ([6944541](https://github.com/Saalman7s/atlas-platform/commit/69445411aaa4703b18033588527d49d8f0b2296b))
* **etebar:** flag protected Personnel rows on mobile conflict instead of silent clear (ETB-M24) ([58cffaf](https://github.com/Saalman7s/atlas-platform/commit/58cffafe1edde64c1d8d52776e0457a75248a770))
* **etebar:** remove election-candidates section (elections ended) ([6fb95fe](https://github.com/Saalman7s/atlas-platform/commit/6fb95fe47b2328b0564cd1555332872543798e7b))
* **kalapix:** dev compose turbo build missing verify-deps env (KPX-M13 part 0) ([7d0765e](https://github.com/Saalman7s/atlas-platform/commit/7d0765edb979de0a3933a7f5c6e60b2354b1f4a1))
* **kalapix:** DTO @IsUrl rejected the inputs the fix was for (KPX-M13 correction) ([56adddc](https://github.com/Saalman7s/atlas-platform/commit/56adddc6470a89503ea776ef8baf08650fa634b0))
* **kalapix:** root-cause the /missing-images URL-fetch failures (KPX-M13) ([a72c567](https://github.com/Saalman7s/atlas-platform/commit/a72c5671ac4609e47bcda2dbeb048bff9318eca9))
* **layout:** hide sidebar on mobile via CSS to prevent SSR overflow (ETB-M25) ([ea47b49](https://github.com/Saalman7s/atlas-platform/commit/ea47b49f11cc39f5b817d511e4eeba2ea7668f32))
* **mobile:** contain tabs/toolbar/settlements/organizations rows on narrow screens (ETB-M25) ([e6b4d45](https://github.com/Saalman7s/atlas-platform/commit/e6b4d458afeeacf55920e06faefce406623ce66b))
* **mobile:** eliminate remaining horizontal-overflow sources on etebar dashboard (ETB-M25) ([785b3b9](https://github.com/Saalman7s/atlas-platform/commit/785b3b9851e5a6b924b23390ba14bc337bbce8ce))
* **next:** allowedDevOrigins برای dev از LAN/WG در ۹ اپ (CORE-M106) ([1c6af93](https://github.com/Saalman7s/atlas-platform/commit/1c6af93096ca3fb2eb67634a9532cfe2bc30f8bb))
* **ops:** ledger ERP comments via add_comment (prod 403); TASK_MANAGEMENT §5 stage 6 measured (SMO-M65) ([ade419b](https://github.com/Saalman7s/atlas-platform/commit/ade419bebb851fb8132537453ac7e7c88367923a))
* **persian-date:** anchor calendar popup with end-0 to prevent RTL viewport overflow (ETB-M25) ([a30b7cd](https://github.com/Saalman7s/atlas-platform/commit/a30b7cdd7b5a2eafbb432ac10904e77b0c52dae7))
* **persian-date:** improve popup comment to use logical direction terms (ETB-M25) ([37857f4](https://github.com/Saalman7s/atlas-platform/commit/37857f4fa80d841eee6c6eade6ddf61a9360e707))
* **persian-date:** jalaali-js as single Jalali engine (ETB-M25) ([b3176f4](https://github.com/Saalman7s/atlas-platform/commit/b3176f4982626c6080cc84c6295e940d87a8b179))
* **persian-date:** use position:fixed for calendar popup to prevent RTL viewport overflow on mobile (ETB-M25) ([072d7e2](https://github.com/Saalman7s/atlas-platform/commit/072d7e29f08c4f5ea7ffa7bc77918782ce242dab))
* **smart-org:** archive reuses live capture stream; show finish message (SMO-M53 card 6d) ([f2929ee](https://github.com/Saalman7s/atlas-platform/commit/f2929eef77e73fb45dad0af7ca6e9941cca6b5e5))
* **smart-org:** Claude usage card accepts null resets_at (idle 5h window), shows login-expired state (SMO-M50) ([8ec523b](https://github.com/Saalman7s/atlas-platform/commit/8ec523bb5bfda5baded924dafd4d8e01ab38ae47))
* **smart-org:** ERP webhook idempotency, JSON-safe subject, task deep link (SMO-M42 card 9) ([8e825ea](https://github.com/Saalman7s/atlas-platform/commit/8e825eace6e1e17f69b7111b24b704fafef864fe))
* **smart-org:** extraction passes a real Claude station on route 1 (SMO-M49 card 7) ([fb583ae](https://github.com/Saalman7s/atlas-platform/commit/fb583ae967dbe826636b2ced643e3d0b1555541f))
* **smart-org:** live assist passes a real Claude station on route 1 (SMO-M49 card 4) ([e2f1538](https://github.com/Saalman7s/atlas-platform/commit/e2f15388355cafa05c76c519680459d000d07127))
* **smart-org:** login drops messenger-link box, assistant wording (SMO-M56 fixes card 16) ([e0a33ee](https://github.com/Saalman7s/atlas-platform/commit/e0a33ee03b09cdc092fd0ea1b9166ed7b8f76fff))
* **smart-org:** PM overdue counts ignore items without a deadline (SMO-M42) ([8133591](https://github.com/Saalman7s/atlas-platform/commit/813359153d1ed061ab7245bde85d2cc92ec11619))
* **smart-org:** refresh JWT name after profile edit (SMO-M56 fixes card 17 follow-up) ([3241e95](https://github.com/Saalman7s/atlas-platform/commit/3241e95329898a635e4b2d4ebe7b23d312fbbcea))
* **smart-org:** soon badge follows Metronic menu pattern (SMO-M53 fixes card 9) ([77633fc](https://github.com/Saalman7s/atlas-platform/commit/77633fcb5aadcc7981ee53a16f0a6f3c5ee6fe29))
* **smart-org:** strip bucket prefix from audioPrefix before S3 list (SMO-M53 card 10a) ([5f364c7](https://github.com/Saalman7s/atlas-platform/commit/5f364c7f9c16fa4d329ca7abe488557090855a20))
* **smart-org:** user message no longer pinned below the reply (SMO-M53 fixes card 1) ([895744c](https://github.com/Saalman7s/atlas-platform/commit/895744cfbfc9de11bf53953856321e45270e0f5f))
* **sms:** keep empty apiKey tolerated for sms.ir/melipayamak (SMO-M56 fixes card 13 follow-up) ([46f62c2](https://github.com/Saalman7s/atlas-platform/commit/46f62c29568f4da40fe487a94cf19bf22a0f5cf5))
* **transcriber:** bounded live decode, idle vs in-flight, measured defaults (SMO-M49 card 1) ([0c69196](https://github.com/Saalman7s/atlas-platform/commit/0c69196e25d375c705372f37f4a496647f3efe16))
* **vakil-yar:** «جلسه با … بذار» anywhere in the sentence triggers the action card (VKL-M11) ([f20e0f6](https://github.com/Saalman7s/atlas-platform/commit/f20e0f61f97281ff4f437e6f00b4a5a2bc624538))
* **vakil-yar:** assistant frame CSS must join [@layer](https://github.com/layer) components, not sit unlayered (VKL-M11) ([fd9dafe](https://github.com/Saalman7s/atlas-platform/commit/fd9dafe828ba863d91546f6ee8c98fb060790a12))
* **vakil-yar:** assistant frame offset must be unlayered CSS; keep chat rows mounted for Radix (VKL-M11) ([65fab7f](https://github.com/Saalman7s/atlas-platform/commit/65fab7ff53f6f8670def58be660b7fa4ce8db60d))
* **vakil-yar:** assistant reads spelled-out dates, ignores year digits as day, keeps the request across corrections (VKL-M11) ([8726e88](https://github.com/Saalman7s/atlas-platform/commit/8726e88ab9b157339ce30ff28b568048e1e5cc7a))
* **vakil-yar:** compute today/tomorrow/weekday dates in code, not by the model (VKL-M11) ([255fa9f](https://github.com/Saalman7s/atlas-platform/commit/255fa9fb6f6b13b7dc415420eb39eb62aa638123))
* **vakil-yar:** leaving the assistant re-expands the main sidebar even after a reload inside it (VKL-M11) ([dba37c4](https://github.com/Saalman7s/atlas-platform/commit/dba37c43c630c56a6ff579663ef45891e952eb7f))
* **vakil-yar:** map @atlas/voice subpaths in tsconfig so the Docker build resolves them (VKL-M11) ([268c329](https://github.com/Saalman7s/atlas-platform/commit/268c329bc70a138dc23722e87a5eb0e9a24452e0))
* **vakil-yar:** sidebar — mini logo when collapsed, restore after full-page exit from the assistant, larger menu text/icons (VKL-M11) ([34d4388](https://github.com/Saalman7s/atlas-platform/commit/34d43881ab65cbbfd61f74968799be55e8d2931e))


### Performance Improvements

* **bonyad-roshd:** reduce hosting dashboard requests ([e324ea9](https://github.com/Saalman7s/atlas-platform/commit/e324ea9a1a4b83a147bfab8edd19271e0a41306f))

## [Unreleased]

### Added - Payroll Management System (2025-01-XX)

#### Database Schema
- Created `MonthlyPayroll` model with fields: month, year, workDays, status (draft/finalized/paid), contract relation
- Created `PayrollItem` model with 50+ fields covering:
  - Personnel data (firstName, lastName, nationalCode, personnelCode, etc.)
  - Wage components (basicWage, housingAllowance, childAllowance, etc.)
  - Benefits (overtime, bonus, commission, etc.)
  - Deductions (insurance, tax, loan, advance, etc.)
  - Gas card allowances (foodAllowance, transportAllowance, schoolAllowance)
  - Calculated totals (totalIncome, totalDeductions, netPay)
- Created `PayrollConfig` model for calculation constants
- Synced schemas in canonical location (`packages/core/database/prisma/payroll/`) and app-local copy (`apps/payroll/prisma/`)
- Generated Prisma client to `@prisma/payroll-client`

#### Excel Import System
- Implemented parser for "حقوق فروردین" sheet (62 columns):
  - Personnel identification fields
  - All wage and benefit components
  - All deduction types
  - Calculated totals
- Implemented parser for "گازکارت فروردین" sheet (29 columns):
  - Food allowance (بن کارت)
  - Transport allowance (گاز کارت)
  - School allowance
- Auto-detection of month/year from Excel header row
- Matching logic for gas card data by lastName
- Robust error handling for missing or malformed data

#### API Endpoints
- `POST /api/monthly-payroll/import` - Import Excel file with contract selection
- `GET /api/monthly-payroll` - List all monthly payrolls with filters (month, year, status, contract)
- `GET /api/monthly-payroll/[id]` - Get detailed payroll with all items
- `PATCH /api/monthly-payroll/[id]` - Update status (draft → finalized → paid)
- `DELETE /api/monthly-payroll/[id]` - Delete draft records (prevents deletion of finalized/paid)

#### UI Pages (Metronic-compliant)
- `/dashboard/monthly-payroll` - List page with:
  - Card layout showing month/year, status badges, contract info
  - Filters for month, year, status, contract
  - Import button opening sheet component
  - Status badges using correct Metronic variants (success/warning/info)
- `/dashboard/monthly-payroll/[id]` - Detail page with:
  - KPI cards showing total income, total deductions, net pay
  - Personnel table with all payroll items
  - Sortable columns
  - Status update actions
  - Delete action (draft only)
- Import sheet component with:
  - Drag-and-drop file upload
  - Contract selection dropdown
  - Progress indicator
  - Success/error toast notifications

#### UI Components
- Copied from etebar to payroll: badge, dialog, form, label, select, sheet, table, toast, dropdown-menu, alert, skeleton, progress, separator, scroll-area
- All components follow Metronic guidelines with proper source comments
- Updated menu with Calendar icon for "حقوق ماهانه"

#### Documentation
- Created `docs/payroll/NEXT_STEPS.md` with comprehensive continuation plan:
  - Setup instructions (database migration, environment variables)
  - Testing procedures
  - Feature roadmap (export, detailed view, edit, workflow, reporting)
  - Code examples for each planned feature
  - Troubleshooting guide
  - Metronic compliance checklist

### Technical Details
- All UI follows `docs/core/TEMPLATE.md` Metronic guidelines
- Source comments present in all copied files
- RTL support with proper Tailwind classes (ps-4, me-2)
- Persian date handling ready (infrastructure in place)
- TypeScript strict mode with zero errors
- Proper error handling and loading states
- Toast notifications using Metronic Alert component pattern

### Sample Data
- Excel file: `docs/payroll/فایل حقوق 140501 فروردین1405- 106355.xlsx`
- 161 personnel records
- Month: فروردین (1)
- Year: 1405
- 62 columns in main sheet, 29 columns in gas card sheet

---

## Notes

- This changelog follows the Conventional Commits format used in the project
- Each entry should include the scope (app/package name) and type (feat/fix/refactor/docs/chore)
- Breaking changes should be clearly marked with `BREAKING CHANGE:` prefix
