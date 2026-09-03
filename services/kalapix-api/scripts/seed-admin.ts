/**
 * ساخت/به‌روزرسانی کاربر ادمین کالاپیکس.
 *
 * تا پیش از افزودن مدل `User` (migration `add_user_auth`)، `apps/kalapix` هیچ
 * احراز هویتی نداشت و روی پروداکشن پشت `127.0.0.1` قفل بود. این اسکریپت اولین
 * کاربر را می‌سازد تا بشود واقعاً وارد شد.
 *
 * ایمپتنت است: اگر کاربری با همان ایمیل باشد، فقط رمز/نام/نقش را به‌روز می‌کند.
 *
 * اجرا:
 *   KALAPIX_DATABASE_URL="postgresql://atlas:atlas@localhost:5432/kalapix_db" \
 *   KALAPIX_ADMIN_EMAIL="admin@example.com" \
 *   KALAPIX_ADMIN_PASSWORD="..." \
 *   pnpm --filter @atlas/kalapix-api seed:admin
 */

import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/kalapix-client';
import bcrypt from 'bcryptjs';
import 'dotenv/config';

const DB_URL = process.env['KALAPIX_DATABASE_URL'];
const EMAIL = process.env['KALAPIX_ADMIN_EMAIL'];
const PASSWORD = process.env['KALAPIX_ADMIN_PASSWORD'];
const NAME = process.env['KALAPIX_ADMIN_NAME'] ?? 'مدیر کالاپیکس';

if (!DB_URL) {
  console.error('خطا: KALAPIX_DATABASE_URL تنظیم نشده است.');
  process.exit(1);
}
if (!EMAIL || !PASSWORD) {
  console.error('خطا: KALAPIX_ADMIN_EMAIL و KALAPIX_ADMIN_PASSWORD الزامی هستند.');
  process.exit(1);
}
// رمز کوتاه روی سروری که قرار است از شبکه در دسترس باشد یعنی همان ریسکی که این
// کار می‌خواست حذفش کند — پس اینجا رد می‌شود، نه فقط هشدار.
if (PASSWORD.length < 12) {
  console.error('خطا: رمز عبور باید حداقل ۱۲ کاراکتر باشد.');
  process.exit(1);
}

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: DB_URL }) });

async function main(): Promise<void> {
  const password = await bcrypt.hash(PASSWORD!, 10);
  const user = await prisma.user.upsert({
    where: { email: EMAIL! },
    update: { password, name: NAME, role: 'ADMIN', isActive: true },
    create: { email: EMAIL!, password, name: NAME, role: 'ADMIN' },
  });
  console.log(`✅ کاربر ادمین آماده است: ${user.email} (${user.role})`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
