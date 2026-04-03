# فاز 3: Worker، BullMQ، MinIO و AI Pipeline

## هدف فاز
انتقال و تنظیم سیستم Worker (پردازش تصاویر) شامل BullMQ queue، ارتباط با AI providers و image pipeline از MVP به atlas-platform.

## پیش‌نیاز
✅ فاز 2 کامل شده — NestJS API با تمام ماژول‌ها بالا می‌آید
✅ Docker services (db, redis, minio) در حال اجرا
✅ `packages/ai-print/*` (core, ai-providers, image-pipeline, prompt-engine) کپی شده‌اند

## گزارش واقعی فاز 2 (آپدیت اجرایی)

### ✅ وضعیت نهایی فاز 2
- `services/ai-print-api/` کامل و buildable است
- همه controller ها با prefix `api/v1/` تنظیم شده‌اند
- DTOها با `class-validator` فعال شده‌اند
- `ValidationPipe` سراسری در `main.ts` فعال است
- health endpointها پاس می‌شوند:
  - `GET /api/v1/health/live` → 200
  - `GET /api/v1/health/ready` → 200 (DB + Redis + MinIO)
- endpointهای token‌دار هم پاس می‌شوند:
  - `GET /api/v1/dashboard/analytics` با `Bearer dev-token-default` → 200
  - `GET /api/v1/pricing/calculate?...` با `Bearer dev-token-default` → 200

### ✅ موارد مهمی که در startup فاز 2 انجام می‌شود
- `prisma db push` قبل از boot اجرا می‌شود
- `prisma generate` قبل از build اجرا می‌شود
- tenant پیش‌فرض با slug=`default` و token=`dev-token-default` به‌صورت upsert ایجاد می‌شود
- سپس `pnpm build` و `node dist/main.js` اجرا می‌شود

### ⚠️ نکات احتیاطی برای شروع فاز 3
- Runtime فعلی API روی Prisma `6.10.1` پایدار شده است (هم‌راستا با `@atlas/database`)
- اگر دوباره token endpointها 500 شدند، اول بررسی کن migration/schema در `aip_db` sync باشد
- Redis اکنون روی `noeviction` تنظیم شده تا Worker/BullMQ پایدار بماند

## گزارش اجرایی نهایی فاز 3 (به‌روز شده)

### ✅ خروجی نهایی پیاده‌سازی‌شده
- BullMQ queue/worker/DLQ با prefix مشترک `aipp:` روی Redis atlas فعال شد.
- `JobWorkerService` کامل با lifecycle، webhook امضاشده HMAC، retry و DLQ فعال است.
- تداخل route سفارشات رفع شد: endpointهای عمومی روی `api/v1/orders/*` و endpoint داخلی روی `api/v1/internal/orders/*`.
- MinIO flow کامل (upload/read/presigned URL) برای original/preview/print-ready کار می‌کند.
- AI fallback و pipeline و prompt-engine با بسته‌های `@aipp/*` در runtime resolve و اجرا می‌شوند.

### ✅ اعتبارسنجی واقعی E2E
- `GET /api/v1/health/ready` → `200` (DB + Redis + MinIO = ok)
- `POST /api/v1/orders/upload` → `inputFile.id` ایجاد شد
- `POST /api/v1/orders` → `orderId` و `jobId` ایجاد شد
- پردازش Worker انجام شد و وضعیت سفارش به `PREVIEW_READY` رسید
- `POST /api/v1/orders/:id/release` → وضعیت `PRINT_READY` و `downloadUrl` برگشت
- `GET /api/v1/jobs/:id` → وضعیت `COMPLETED`
- کلیدهای Redis با الگوی `aipp:*` مشاهده شدند (ایزولیشن queue تایید شد)

## ⚠️ نکات معماری مهم
- Worker فعلاً **in-process** درون NestJS API اجرا می‌شود (نه container جداگانه)
- `JobWorkerService` بزرگ‌ترین فایل سرویس است (~516 خط) — به چند patch تقسیم کن
- Redis برای BullMQ از `atlas-redis` مشترک (port 6379 داخلی) استفاده می‌کند — بدون port روی host
- MinIO برای ذخیره تصاویر (original, preview, print-ready) استفاده می‌شود
- AI providers از `@aipp/ai-providers` و image pipeline از `@aipp/image-pipeline` import می‌شوند

---

## تسک 3.1: انتقال Jobs Module — فایل‌های پایه

### فایل‌ها:
```bash
cp /home/saeed/projects/ai-print-platform/apps/api/src/jobs/jobs.constants.ts services/ai-print-api/src/jobs/
cp /home/saeed/projects/ai-print-platform/apps/api/src/jobs/jobs.service.ts services/ai-print-api/src/jobs/
cp /home/saeed/projects/ai-print-platform/apps/api/src/jobs/jobs.controller.ts services/ai-print-api/src/jobs/
cp /home/saeed/projects/ai-print-platform/apps/api/src/jobs/jobs.module.ts services/ai-print-api/src/jobs/
```

### بازبینی `jobs.constants.ts`:
```typescript
export const IMAGE_JOB_QUEUE_NAME = 'image-jobs';
export const PROCESS_JOB_NAME = 'process-job';
export const IMAGE_JOB_DEAD_LETTER_QUEUE_NAME = 'image-jobs-dead-letter';
```

### بازبینی `jobs.service.ts`:
- `JobsService` مسئول ایجاد job در DB و enqueue کردن در BullMQ
- متدهای اصلی: `enqueue`, `getById`, `getQueue`, `addToDeadLetterQueue`, `getDeadLetterQueue`
- Redis connection از env vars خوانده می‌شود
- Queue options: `attempts`, `backoff` (exponential)، `removeOnComplete`, `removeOnFail`
- **⚠️ بدون `any`** — type `EnqueueJobInput` تعریف شده

### بازبینی `jobs.module.ts`:
```typescript
@Module({
  imports: [AiModule, StorageModule],
  controllers: [JobsController],
  providers: [JobsService, JobWorkerService],
  exports: [JobsService],
})
```

### چک‌لیست:
- [ ] `jobs.constants.ts` با 3 constant
- [ ] `JobsService` با enqueue و DLQ logic
- [ ] `JobsModule` با import های AiModule و StorageModule
- [ ] بدون `any` و `console.log`

**کامیت:** `feat(ai-print-api): add jobs module base (service, constants, controller)`

---

## تسک 3.2: انتقال JobWorkerService — بخش اول (ساختار و lifecycle)

### فایل: `services/ai-print-api/src/jobs/job-worker.service.ts`

از مبدأ کپی کن:
```bash
cp /home/saeed/projects/ai-print-platform/apps/api/src/jobs/job-worker.service.ts services/ai-print-api/src/jobs/
```

> ⚠️ این فایل ~516 خط است. بعد از کپی بازبینی کامل کن.

### ساختار کلی `JobWorkerService`:
```typescript
@Injectable()
export class JobWorkerService implements OnModuleInit, OnApplicationShutdown {
  private readonly logger = new Logger(JobWorkerService.name);
  private worker: Worker<ProcessJobPayload> | null = null;
  private queueEvents: QueueEvents | null = null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly jobsService: JobsService,
    private readonly aiFallback: AiFallbackService,
    private readonly minioService: MinioService,
  ) {}

  // onModuleInit: ایجاد Worker و QueueEvents
  // onApplicationShutdown: بستن Worker و Queue
  // processJob: پردازش اصلی job
}
```

### وابستگی‌ها:
- `@aipp/ai-providers` → `ProcessImageInput` type
- `@aipp/image-pipeline` → `runImagePipeline` function
- `@prisma/client` → `FileType`, `JobStatus`, `OrderStatus`
- `bullmq` → `Job`, `QueueEvents`, `Worker`

### بازبینی lifecycle:
- `onModuleInit`: Worker با concurrency از `JOB_WORKER_CONCURRENCY` env var
- `onApplicationShutdown`: graceful shutdown — بستن worker، queueEvents، و queue
- Redis connection از env vars

### چک‌لیست:
- [ ] import ها از `@aipp/*` درست resolve می‌شوند
- [ ] `OnModuleInit` و `OnApplicationShutdown` implement شده
- [ ] بدون `any` — type های `ProcessJobPayload` و `UploadedInputFile` تعریف شده
- [ ] بدون `console.log` — فقط `this.logger`

**کامیت:** `feat(ai-print-api): add job worker service`

---

## تسک 3.3: بازبینی processJob — منطق پردازش اصلی

### فلوی کامل processJob:
1. آپدیت job status به `RUNNING`
2. لود order با tenant
3. آپدیت order status به `PROCESSING` + ارسال webhook
4. لود input file از MinIO (اگر موجود)
5. فراخوانی AI provider با fallback
6. اجرای image pipeline (watermark, CMYK, DPI, preview)
7. آپلود نتایج به MinIO (original, preview, print-ready)
8. ذخیره فایل‌ها در DB
9. آپدیت order status به `PREVIEW_READY` + ارسال webhook
10. آپدیت job status به `COMPLETED`
11. در صورت خطا: retry یا DLQ

### نقاط بازبینی:
- **Webhook**: HMAC-SHA256 signature — متد `sendWebhookIfConfigured`
- **Input file loading**: از MinIO بر اساس `inputFileId` — با بررسی tenant
- **Pipeline input**: ترتیب: base64 > URL > uploaded input > mock image
- **Mock image**: SVG-based برای حالت `AI_PROVIDER_MOCK=true`
- **Cost estimation**: محاسبه تخمینی هزینه provider
- **Error handling**: در attemptهای نهایی → DLQ + order status FAILED

### ⚠️ بازبینی type safety:
- `result` از AI provider باید type `ProcessImageResult` داشته باشد (نه `any`)
- `error` در catch باید `error instanceof Error` بررسی شود ✅
- `job.data` باید type `ProcessJobPayload` داشته باشد ✅

### چک‌لیست:
- [ ] فلوی 11 مرحله‌ای کامل کار می‌کند
- [ ] Webhook با HMAC signature
- [ ] DLQ برای job های failed
- [ ] Mock image برای development
- [ ] بدون `any`

**کامیت:** `refactor(ai-print-api): review and fix job worker type safety`

---

## تسک 3.4: تنظیم packages/ai-print — بازبینی و fix

### بررسی resolve شدن packages:

#### `packages/ai-print/core/package.json`:
```json
{
  "name": "@aipp/core",
  "version": "1.0.0",
  "main": "src/index.ts",
  "types": "src/index.ts"
}
```

#### `packages/ai-print/ai-providers/package.json`:
```json
{
  "name": "@aipp/ai-providers",
  "version": "1.0.0",
  "main": "src/index.ts",
  "types": "src/index.ts"
}
```

#### `packages/ai-print/image-pipeline/package.json`:
```json
{
  "name": "@aipp/image-pipeline",
  "version": "1.0.0",
  "main": "src/index.ts",
  "types": "src/index.ts"
}
```

#### `packages/ai-print/prompt-engine/package.json`:
```json
{
  "name": "@aipp/prompt-engine",
  "version": "1.0.0",
  "main": "src/index.ts",
  "types": "src/index.ts"
}
```

### تست resolve:
```bash
# از root atlas-platform:
pnpm --filter @aipp/core build 2>&1 || echo "no build script - OK"
pnpm --filter @aipp/ai-providers build 2>&1 || echo "no build script - OK"
pnpm --filter @aipp/image-pipeline build 2>&1 || echo "no build script - OK"
pnpm --filter @aipp/prompt-engine build 2>&1 || echo "no build script - OK"
```

### ⚠️ اگر package ها `build` script ندارند:
- NestJS از TypeScript مستقیم resolve می‌کند (از طریق `tsconfig.json` paths)
- مطمئن شو `tsconfig.json` در `services/ai-print-api/` مسیر packages را داشته باشد:
```json
{
  "compilerOptions": {
    "paths": {
      "@aipp/core": ["../../packages/ai-print/core/src"],
      "@aipp/ai-providers": ["../../packages/ai-print/ai-providers/src"],
      "@aipp/image-pipeline": ["../../packages/ai-print/image-pipeline/src"],
      "@aipp/prompt-engine": ["../../packages/ai-print/prompt-engine/src"]
    }
  }
}
```

### چک‌لیست:
- [ ] هر 4 package دارای `package.json` صحیح
- [ ] `index.ts` هر package همه export ها را دارد
- [ ] `tsconfig.json` در NestJS API مسیرها را resolve می‌کند
- [ ] `pnpm install` بدون خطا

**کامیت:** `fix(ai-print): configure package resolution for @aipp/* packages`

---

## تسک 3.5: تنظیم AI Provider — mock mode برای development

### بررسی env var:
```env
AI_PROVIDER_MOCK=true
```

### بازبینی `@aipp/ai-providers`:
- وقتی `AI_PROVIDER_MOCK=true` است، provider ها باید mock response برگردانند
- `FallbackService` ترتیب provider ها: primary → secondary → tertiary
- Provider های موجود: OpenAI, Gemini, GapGPT

### بازبینی `packages/ai-print/ai-providers/src/fallback.service.ts`:
- باید mock mode را از env بخواند
- در mock mode: بدون فراخوانی واقعی API
- Return type باید `ProcessImageResult` باشد

### بازبینی هر provider:
- `openai.provider.ts` (~63 خط)
- `gemini.provider.ts` (~70 خط)
- `gapgpt.provider.ts` (~236 خط)

### چک‌لیست:
- [ ] Mock mode با `AI_PROVIDER_MOCK=true` کار می‌کند
- [ ] Fallback logic: اگر provider اول fail شد، دومی تلاش می‌شود
- [ ] هر provider `AiProvider` interface را implement می‌کند
- [ ] بدون `any`

**کامیت:** `feat(aipp-providers): verify AI provider mock mode and fallback`

---

## تسک 3.6: تنظیم Image Pipeline

### بازبینی `@aipp/image-pipeline`:
- `runImagePipeline({ original, tenantName })` — تابع اصلی
- مراحل pipeline:
  1. **DPI Normalizer**: تنظیم DPI به 300
  2. **Watermark**: اضافه کردن واترمارک tenant
  3. **Preview Generator**: ایجاد preview با کیفیت پایین
  4. **CMYK Converter**: تبدیل به CMYK برای چاپ
  5. **Print Margins**: اضافه کردن حاشیه چاپ

### فایل‌های pipeline:
| فایل | خطوط | وظیفه |
|------|-------|-------|
| `pipeline.ts` | 79 | orchestrator اصلی |
| `watermark.ts` | 57 | اضافه کردن واترمارک |
| `cmyk-converter.ts` | 82 | تبدیل RGB→CMYK |
| `dpi-normalizer.ts` | 7 | تنظیم DPI |
| `preview-generator.ts` | 21 | ایجاد preview |
| `print-margins.ts` | 26 | حاشیه چاپ |

### وابستگی‌های image pipeline:
- `sharp` — پردازش تصویر (باید در root `package.json` باشد)
- اگر `sharp` نصب نیست:
```bash
# در روت atlas-platform:
pnpm add sharp
pnpm add -D @types/sharp
```

### تست pipeline:
```bash
# اگر pipeline تست standalone دارد:
cd packages/ai-print/image-pipeline
npx ts-node -e "import { runImagePipeline } from './src'; console.log('OK')"
```

### چک‌لیست:
- [ ] `sharp` نصب شده در root
- [ ] `runImagePipeline` بدون خطا import می‌شود
- [ ] 5 مرحله pipeline پیکربندی شده
- [ ] خروجی: `{ original, preview, printReady, metadata }`

**کامیت:** `feat(aipp-pipeline): verify image pipeline integration`

---

## تسک 3.7: تنظیم Prompt Engine

### بازبینی `@aipp/prompt-engine`:
- `buildPrompt(services, customPrompt, qualityTier)` — تابع اصلی
- Template ها:
  - `background-remove.ts`
  - `poster-create.ts`
  - `clothing-change.ts`
  - `portrait-retouch.ts`
  - `photo-restore.ts`
  - `artistic-style.ts`

### بازبینی `builder.ts` (~41 خط):
- بر اساس `ServiceType[]` template مناسب را انتخاب می‌کند
- `customPrompt` به انتها اضافه می‌شود
- `qualityTier` کیفیت خروجی را تعیین می‌کند

### چک‌لیست:
- [ ] `buildPrompt` بدون خطا import می‌شود
- [ ] Template ها برای 6 service type وجود دارند
- [ ] `@aipp/core` enum `ServiceType` با template ها match می‌کند

**کامیت:** `feat(aipp-prompt): verify prompt engine templates`

---

## تسک 3.8: تست End-to-End — فلوی کامل

### پیش‌نیاز:
```bash
# بالا آوردن services:
docker compose up -d db redis minio

# Migration:
cd services/ai-print-api
npx prisma db push

# اجرای API:
pnpm start:dev
```

### تست گام به گام:

#### 1. ایجاد Tenant (خودکار از طریق default):
```bash
curl -H "Authorization: Bearer dev-token-default" \
  http://localhost:4010/api/v1/health/ready
```

#### 2. آپلود تصویر:
```bash
curl -X POST -H "Authorization: Bearer dev-token-default" \
  -F "file=@test-image.jpg" \
  http://localhost:4010/api/v1/orders/upload
# باید inputFile.id برگرداند
```

#### 3. ثبت سفارش:
```bash
curl -X POST -H "Authorization: Bearer dev-token-default" \
  -H "Content-Type: application/json" \
  -d '{"services":["portrait_retouch"],"inputFileId":"<INPUT_FILE_ID>"}' \
  http://localhost:4010/api/v1/orders
# باید orderId و jobId برگرداند
```

#### 4. بررسی وضعیت:
```bash
curl -H "Authorization: Bearer dev-token-default" \
  http://localhost:4010/api/v1/orders/<ORDER_ID>
# باید status و files (preview + print-ready) برگرداند
```

#### 5. Release HQ:
```bash
curl -X POST -H "Authorization: Bearer dev-token-default" \
  http://localhost:4010/api/v1/orders/<ORDER_ID>/release
# باید downloadUrl برگرداند
```

### ⚠️ در صورت خطا:
- لاگ NestJS را بررسی کن
- Redis connection: `redis-cli -p 6379 ping`
- MinIO health: `docker exec atlas-minio-dev curl http://localhost:9000/minio/health/live`
- DB connection: `docker exec atlas-postgres-dev psql -U atlas -d aip_db`
- ⚠️ DB, Redis و MinIO API فقط از داخل Docker قابل دسترسی‌اند — از `docker exec` استفاده کن

### چک‌لیست نهایی:
- [ ] Upload → InputFile ایجاد شد
- [ ] Create Order → Job در queue قرار گرفت
- [ ] Worker → Job پردازش شد (mock یا real)
- [ ] Files → Preview و PrintReady در MinIO ذخیره شد
- [ ] Status → PREVIEW_READY
- [ ] Release → downloadUrl برگشت
- [ ] لاگ‌ها بدون خطای critical

**کامیت:** `test(ai-print-api): verify end-to-end image processing pipeline`

---

## خلاصه فاز 3

### کامیت‌های این فاز:
1. `feat(ai-print-api): add jobs module base (service, constants, controller)`
2. `feat(ai-print-api): add job worker service`
3. `refactor(ai-print-api): review and fix job worker type safety`
4. `fix(ai-print): configure package resolution for @aipp/* packages`
5. `feat(aipp-providers): verify AI provider mock mode and fallback`
6. `feat(aipp-pipeline): verify image pipeline integration`
7. `feat(aipp-prompt): verify prompt engine templates`
8. `test(ai-print-api): verify end-to-end image processing pipeline`

### نتیجه:
- Worker (in-process) با BullMQ کاملاً کار می‌کند
- AI providers با mock mode و fallback logic
- Image pipeline: watermark, CMYK, DPI, preview, print margins
- Prompt engine با 6 template
- فلوی کامل: upload → order → process → preview → release
