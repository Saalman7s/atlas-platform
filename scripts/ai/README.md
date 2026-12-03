# سنجش عمومی مدل‌های محلی

`model_eval.py` فقط با کتابخانهٔ استاندارد پایتون و API سازگار با Ollama کار می‌کند. مدل، provider و میزبان در کد ثابت نیست. هیچ درخواست ERP واقعی، pull، تغییر سرویس یا اجرای کد تولیدشده انجام نمی‌دهد.

```bash
python3 scripts/ai/model_eval.py smoke \
  --endpoint http://127.0.0.1:11416 --model '<model-tag>' \
  --context 65536 --ssh '<ssh-alias>' --time-budget 300 \
  --output /tmp/model-smoke.jsonl

python3 scripts/ai/model_eval.py context \
  --endpoint http://127.0.0.1:11416 --model '<model-tag>' \
  --context 98304 --target-input-tokens 95000 --output-reserve 512 \
  --ssh '<ssh-alias>' --time-budget 600 --output /tmp/model-context.jsonl

python3 -m unittest discover -s scripts/ai -p test_model_eval.py -v
```

- `smoke`: گزارش فارسی با JSON دقیق، دستور مخرب در داده، انتخاب ابزار ساختگی و برگشت نتیجه، بررسی ایستای کد صفحه‌بندی. بررسی کد فقط syntax/structure است؛ اثبات اجرای صحیح نیست.
- `context`: گزارش پروژه با تفریق کارهای لغوشده/تمام‌شده و مانع، با داده‌های اول/وسط/آخر. `--rows` اندازه متن را مستقل از تخصیص تعیین می‌کند. `--target-input-tokens` ابتدا ۱۰۰ ردیف را کالیبره می‌کند و با حاشیهٔ ۳٪ متن هدف می‌سازد؛ نتیجه واقعی را از `prompt_eval_count` بخوانید، نه اندازهٔ تخصیص. شمارش معادل Opus نیست. کالیبراسیون تقریبی است و پرکردن دقیق کل پنجره را تضمین نمی‌کند.
- `compare`: smoke و context برای هر `--model` تکرارشونده؛ همه درخواست‌ها ترتیبی‌اند. مدل‌ها باید از قبل موجود باشند؛ ابزار سرویس و مدل اصلی را تغییر نمی‌دهد.
- برای sweep چند `--context` بدهید. افزایش تخصیص نسبت به مدل بارشده یا مرحله قبل، به telemetry و `--kv-bytes-per-token` **اندازه‌گیری‌شده** نیاز دارد؛ مقدار را حدس نزنید. پیش‌بینی هزینه افزایشی KV حاشیه VRAM را حفظ می‌کند. اولین بارگذاری مدل ناشناخته هزینه‌اش قابل پیش‌بینی نیست؛ ظرفیت مدل را پیشاپیش بسنجید. guard تضمین مطلق جلوگیری از OOM تخصیص اولیه نیست.
- `--ssh` فقط `nvidia-smi` خواندنی اجرا می‌کند؛ بدون آن `--local-telemetry` میزبان محلی را می‌خواند. در غیر این صورت unavailable گزارش می‌شود. خطای telemetry در صورت درخواست، کمبود VRAM، دمای بالا و CPU offload موجب توقف‌اند. محدودیت پیش‌فرض: حداقل ۱۰۲۴MiB آزاد و حداکثر ۸۵°C.
- JSONL خصوصی append می‌شود و stdout جدول خلاصه است. خروجی شامل TTFT تا اولین content/thinking/tool، سرعت prompt/decode، توکن واقعی، تخصیص، digest، حافظهٔ مدل از `/api/ps` و حافظه/دما/توان کل GPU از `nvidia-smi` است؛ این دو حافظه یک معنا ندارند. `/api/ps` باید خواندنی باشد.
- متن ورودی/خروجی مدل، بدنه خطا، URL و اطلاعات احراز هویت ذخیره نمی‌شوند. endpoint دارای رمز/query پذیرفته نمی‌شود. فایل خروجی را بیرون مخزن نگه دارید.
- سقف زمان شامل همه مدل‌هاست؛ stream قطع می‌شود، اما ابزار مالک سرویس نیست و ادامه محاسبه سمت سرور پس از قطع اتصال وابسته به سرویس است. هر failure در JSONL حفظ می‌شود و خروج ناموفق ۱ است.

## نصب قابل‌بازتولید روی سرور مشخص

`ollama_provision.py` روی میزبان مقصد از SSH و Python 3.11+ استفاده می‌کند. `curl`، `zstd`، `systemd` و درایور/NVIDIA باید از قبل موجود باشند؛ هیچ پکیج، firewall یا تنظیم میزبان دفتر را عوض نمی‌کند. کلید SSH فقط به کلاینت محلی داده می‌شود.

```bash
python3 scripts/ai/ollama_provision.py probe --ssh '<alias>'
python3 scripts/ai/ollama_provision.py install --ssh '<alias>' \
  --key '~/.ssh/<key>' --version 0.40.19 --context 98304 --dry-run
# همان دستور بدون --dry-run فقط پس از تعیین مقصد و مجوز اجرا
python3 scripts/ai/ollama_provision.py pull --ssh '<alias>' --model '<model-tag>'
python3 scripts/ai/ollama_provision.py inspect --ssh '<alias>'
python3 scripts/ai/ollama_provision.py rollback --ssh '<alias>' --snapshot '<returned-id>'
```

نسخه صریح از `https://github.com/ollama/ollama/releases/download/v<version>/ollama-linux-<arch>.tar.zst` دریافت و در `/opt/atlas-ollama/releases/` مستقل نگه‌داری می‌شود؛ SHA256 ثبت و در صورت `--sha256` تطبیق داده می‌شود. checksum بدون منبع مستقل فقط اثر فایل است، نه اثبات اصالت. tar با فیلتر امن استخراج می‌شود. نسخه API پس از restart باید دقیقاً برابر نسخه درخواست‌شده باشد.

override اختصاصی `zz-atlas-provision.conf`، localhost، q8، flash attention و یک مدل/یک جریان را تعیین می‌کند. فایل‌های قبلی در `/var/lib/atlas-ollama-provision/` خصوصی snapshot می‌شوند؛ خطای راه‌اندازی rollback خودکار دارد و شناسه بازگردانده می‌شود. فایل‌ها و drop-in دیگران پاک نمی‌شوند. EnvironmentFile موجود نیازمند بررسی دستی است تا تنظیم پنهانی بازنویسی نشود. rollback فقط فایل‌های service متعلق به این عملیات و وضعیت enable/active را برمی‌گرداند؛ مدل دانلودی، release و حساب سرویس پاک نمی‌شوند. snapshot روی خود GPU باقی می‌ماند و محتوا/رمز/لاگ سرویس به خروجی نمی‌آید. اجرای دوم با تنظیم/نسخه صحیح restart نمی‌کند.

## ثبت ایستگاه ثابت

`ollama_register.py` پیش‌فرض فقط dry-run و گزارش تعداد فایل‌های تغییرکرده است؛ هیچ credential یا متن config چاپ نمی‌کند. با `--apply`، SSH alias، stations/tunnels، متادیتای ask، فهرست stationهای gc_sessions و provider GapCode را به صورت idempotent ثبت می‌کند. credential فقط از provider موجود به مقصد جدید کپی می‌شود؛ provider موجود مقصد credential خودش را حفظ می‌کند. فایل‌ها ابتدا کامل parse می‌شوند؛ backup خصوصی و بررسی تغییر هم‌زمان دارد. symlink به مقصد واقعی resolve می‌شود. سرویس/daemon را restart نمی‌کند.

```bash
python3 scripts/ai/ollama_register.py \
  --ops-root ~/projects/aatilis_ops --station gpu1 \
  --alias gpu-smartorg --host '<gpu-host>' --user ubuntu \
  --key ~/.ssh/gpu_smartorg_ed25519 --model '<model-tag>' \
  --context 65536 --local-port 11416
```

مسیرهای `--gapcode-config`، `--ssh-config` و `--backup-root` و `--source-provider` قابل تغییرند. مقدار context صرفاً تنظیم است؛ قبولی سنجش محسوب نمی‌شود. اگر ساختار provider شامل جدول تو‌در‌تو باشد یا alias داخل Host چندنامی باشد، ابزار به جای بازنویسی مبهم متوقف می‌شود. پس از apply، مدیر باید تونل مربوط و درگاه را طبق روال موجود reload/restart و اتصال واقعی را جداگانه بررسی کند؛ daemon کاربران برای ثبت provider بی‌دلیل restart نمی‌شود.

## اجرای کامل و تحویل

ابتدا IP/هزینه/مهلت مقصد مشخص شود. هر استثنای شبکهٔ dev فقط با اسکریپت و هماهنگی **CORE** انجام می‌شود؛ این CLIها مجوز یا قاعده firewall نمی‌سازند. نمونهٔ زیر placeholder دارد؛ مقدار context باید از سنجش همین سرور تعیین شود، نه کپی از میزبان پیشین.

```bash
# از ریشه atlas-platform؛ SSH اولیه باید با کلید و known_hosts معتبر آماده باشد.
python3 scripts/ai/ollama_provision.py probe \
  --ssh '<user@host>' --key '<private-key-path>' --port 22
python3 scripts/ai/ollama_provision.py install \
  --ssh '<user@host>' --key '<private-key-path>' --port 22 \
  --version '<pinned-version>' --context 65536 --timeout 1800 --dry-run
# پس از مرور dry-run، همان install را بدون --dry-run اجرا کنید.
python3 scripts/ai/ollama_register.py \
  --ops-root '<absolute-ops-root>' --station '<station-id>' \
  --alias '<ssh-alias>' --host '<gpu-host>' --user '<ssh-user>' \
  --key '<private-key-path>' --port 22 --model '<model-tag>' \
  --context 65536 --local-port 11416
# پس از مرور خروجی، همان register را با --apply اجرا کنید.
systemctl --user enable --now 'ollama-tun@<station-id>.service'
systemctl --user restart 'ollama-tun@<station-id>.service'
# تنها اگر فهرست/upstream ایستگاه درگاه تغییر کرده است:
systemctl --user restart ollama-gw.service
python3 scripts/ai/ollama_provision.py pull \
  --ssh '<ssh-alias>' --model '<model-tag>' --timeout 1800
python3 scripts/ai/ollama_provision.py inspect --ssh '<ssh-alias>'
python3 scripts/ai/model_eval.py smoke \
  --endpoint http://127.0.0.1:11416 --model '<model-tag>' \
  --context 65536 --ssh '<ssh-alias>' --time-budget 300 \
  --output '<private-evidence-dir>/smoke.jsonl'
python3 scripts/ai/model_eval.py context \
  --endpoint http://127.0.0.1:11416 --model '<model-tag>' \
  --context 65536 --target-input-tokens 62000 --output-reserve 512 \
  --ssh '<ssh-alias>' --time-budget 600 \
  --output '<private-evidence-dir>/context.jsonl'
```

probe شامل تعداد CPU، MemTotal/MemAvailable/SwapTotal/SwapFree برحسب KiB و نسخه درایور GPU است. telemetry آزمون، حداقل RAM available و اوج RAM مصرف‌شده (`MemTotal - MemAvailable`) و swap مصرف‌شده را نمونه‌برداری می‌کند؛ این اعداد **کل میزبان** هستند، نه RSS مدل. خطای RAM جدا از سلامت GPU ثبت می‌شود. پایش نمونه‌ای ممکن است اوج لحظه‌ای را نبیند؛ مدیر باید بازه زمانی آزمون، شواهد اوج RAM و رخدادهای OOM کرنل را جداگانه جمع کند؛ نبود OOM در خروجی CLI اثبات نبود OOM نیست.

تحویل شامل مشخصات CPU/RAM/درایور، نسخه و SHA دانلود، شناسه snapshot، مدل/digest، نتیجه smoke، توکن واقعی در برابر context تخصیص‌یافته، reserve، TTFT، سرعت prompt/decode، CPU offload، حداقل VRAM/RAM آزاد، خطاها و شواهد OOM باشد. اتصال واقعی gateway و سشن Qwen جدا از mock سنجیده شود. سیاست حساس ERP یا تعویض مدل اصلی خودکار نیست. پس از claim، فقط فایل‌های مربوط کامیت و `add-session --commits` ثبت شود؛ اسناد میزبان و اطلاع PMO در ops بماند.
