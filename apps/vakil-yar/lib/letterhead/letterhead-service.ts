// منطق سربرگ و مهر (S1-J) — طبق قاعده‌ی پلتفرم منطق Prisma مستقیم در page/route
// نمی‌نویسیم، فقط از اینجا صدا می‌زنیم (الگوی lib/case/case-service.ts).
import { db } from '@/lib/db'
import type { CurrentUser } from '@/lib/current-user'
import { letterheadRoleLabels } from './labels'

export type LetterheadContext = {
  fullName: string
  roleLabel: string
  licenseNumber: string | null
  barAssociation: string | null
  officeAddress: string | null
  contactPhone: string | null
  contactEmail: string | null
  letterhead: { fileUrl: string; stampUrl: string | null } | null
}

/**
 * اطلاعات لازم برای رندر سربرگ (پیش‌فرض یا اختصاصی) کاربر جاری:
 * - نام/نقش از سشن (Membership.roleKey) — هر عضوی این‌ها را دارد.
 * - شماره پروانه/کانون/نشانی/تماس از LawyerProfile — ممکن است ناقص باشد (spec بند ۳:
 *   اگر ناقص بود آن خط از UI حذف می‌شود، نه اینکه جای خالی چاپ شود).
 * - `letterhead`: سربرگ اختصاصی آپلودشده (اگر کاربر یکی ساخته باشد) — یک ردیف در هر
 *   عضویت کافی است (مارکت‌پلیس چند قالبی خارج از این تسک است)، پس آخرین رکورد را برمی‌داریم.
 */
export async function getLetterheadContext(user: CurrentUser, tenantId: string): Promise<LetterheadContext> {
  const [profile, letterhead] = await Promise.all([
    db.lawyerProfile.findUnique({
      where: { userId: user.id },
      select: {
        licenseNumber: true,
        barAssociation: true,
        officeAddress: true,
        contactPhone: true,
        contactEmail: true,
      },
    }),
    user.membershipId
      ? db.letterhead.findFirst({
          where: { tenantId, membershipId: user.membershipId },
          orderBy: { createdAt: 'desc' },
        })
      : Promise.resolve(null),
  ])

  return {
    fullName: user.name,
    roleLabel: user.roleKey ? letterheadRoleLabels[user.roleKey] : '',
    licenseNumber: profile?.licenseNumber ?? null,
    barAssociation: profile?.barAssociation ?? null,
    officeAddress: profile?.officeAddress ?? null,
    contactPhone: profile?.contactPhone ?? null,
    contactEmail: profile?.contactEmail ?? null,
    letterhead: letterhead ? { fileUrl: letterhead.fileUrl, stampUrl: letterhead.stampUrl } : null,
  }
}

export class LetterheadFileRequiredError extends Error {}

/**
 * ثبت/به‌روزرسانی سربرگ اختصاصی + مهرِ عضویت جاری. یک ردیف Letterhead به ازای هر
 * عضویت کافی است — اگر از قبل هست به‌روز می‌شود، وگرنه ساخته می‌شود. فراخوان (route)
 * مسئول است قابلیت `letterhead.custom.upload` را قبل از صدازدن این تابع چک کند.
 *
 * مهر بدون سربرگ معنا ندارد (فیلد `fileUrl` روی مدل الزامی است) — اگر کاربر هنوز
 * سربرگی نساخته و فقط مهر فرستاده، خطای مشخص می‌دهیم تا UI بگوید «اول سربرگ را
 * بارگذاری کن».
 */
export async function upsertCustomLetterhead(
  tenantId: string,
  membershipId: string,
  input: { fileUrl?: string; stampUrl?: string },
) {
  const existing = await db.letterhead.findFirst({
    where: { tenantId, membershipId },
    orderBy: { createdAt: 'desc' },
  })

  if (existing) {
    return db.letterhead.update({
      where: { id: existing.id },
      data: {
        ...(input.fileUrl !== undefined ? { fileUrl: input.fileUrl } : {}),
        ...(input.stampUrl !== undefined ? { stampUrl: input.stampUrl } : {}),
      },
    })
  }

  if (!input.fileUrl) {
    throw new LetterheadFileRequiredError('ابتدا باید تصویر سربرگ اختصاصی بارگذاری شود')
  }

  return db.letterhead.create({
    data: {
      tenantId,
      membershipId,
      name: 'سربرگ اختصاصی',
      fileUrl: input.fileUrl,
      stampUrl: input.stampUrl ?? null,
      isDefault: true,
    },
  })
}
