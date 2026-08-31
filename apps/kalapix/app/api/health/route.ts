// همان الگوی بقیهٔ اپ‌های اطلس (etebar، bazaar، …).
//
// ⚠️ چرا دیر اضافه شد: `apps/kalapix` تنها اپ Next پلتفرم بود که این مسیر را نداشت.
// تا وقتی فقط dev بود کسی متوجه نشد؛ در اولین دیپلوی پروداکشن (۱۴۰۵/۰۶/۰۹) بلاک
// compose یک healthcheck روی `/api/health` داشت که همیشه ۴۰۴ می‌گرفت، پس کانتینر
// هیچ‌وقت healthy نمی‌شد و هر سرویسی که با `condition: service_healthy` منتظرش
// می‌ماند گیر می‌کرد.
import { NextResponse } from 'next/server'

export async function GET() {
  return NextResponse.json({ status: 'ok', app: 'kalapix' })
}
