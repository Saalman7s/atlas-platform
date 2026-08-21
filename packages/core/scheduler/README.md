# @atlas/scheduler

Runner عمومی برای job های زمان‌بندی‌شده در اپ‌های Next.js این مونوریپو — نه یک صف پیام
(Redis/Celery/BullMQ)، فقط یک الگوی مشترک برای اجرای چند job مستقل با گزارش ساختاریافته.

## چرا این شکل

مونوریپو زیرساخت صف پیام (Redis broker, worker process) ندارد و اضافه‌کردنش برای یک
یادآوری پیامکی روزی چند بار زیاده‌روی است. الگوی سبک‌تر: یک کرون سطح سرور (مشابه
`scripts/deploy/setup-cron.sh` موجود برای بکاپ) هر چند دقیقه یک API route را با یک
secret token صدا می‌زند؛ آن route از `runScheduledJobs()` استفاده می‌کند.

روال کلی (idempotency با دیدوپ‌فلگ، لاگ ساختاریافته، خطای هر job مستقل از بقیه) از
تجربه‌ی `scheduler_service`/Celery beat در پروژه‌ی shaback الگو گرفته شده — با این تفاوت
که آنجا Celery/Redis واقعی دارد و اینجا صرفاً یک HTTP endpoint است.

## مصرف در یک اپ

```ts
// apps/<app>/lib/jobs/my-job.ts
import type { ScheduledJob } from '@atlas/scheduler'

export const myJob: ScheduledJob = {
  name: 'my-job',
  async run() {
    // idempotency را خودِ job با یک فلگ/dedupe key در دیتابیس تضمین می‌کند
    return { processed: 3 }
  },
}
```

```ts
// apps/<app>/app/api/cron/route.ts
import { runScheduledJobs, verifyCronSecret } from '@atlas/scheduler'
import { myJob } from '@/lib/jobs/my-job'

export async function POST(request: Request) {
  if (!verifyCronSecret(request, process.env.CRON_SECRET)) {
    return Response.json({ success: false, error: 'unauthorized' }, { status: 401 })
  }
  const results = await runScheduledJobs([myJob])
  return Response.json({ success: true, results })
}
```

سپس روی سرور:

```bash
*/5 * * * * curl -sf -X POST -H "x-cron-secret: $CRON_SECRET" https://your-app/api/cron
```

هر اپ `CRON_SECRET` جدا و مستقل خودش را دارد — هیچ secret مشترکی بین اپ‌ها نیست.
