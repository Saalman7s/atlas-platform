// بارگذاری سمت سرور داده‌ی «حساب کاربری» — یک جا، تا چهار صفحه‌ی این بخش
// (پروفایل، ویرایش پروفایل، پروفایل سازمان، تنظیمات) هر کدام پرس‌وجوی خودشان را
// از نو نسازند.
//
// Source (شکل): apps/smart-org/app/dashboard/projects/[id]/_components/load-project.ts
// (لودر سمت سرور جدا از صفحه) + الگوی `db` ی `app/dashboard/org-chart/page.tsx`.
//
// drift از شبک: شبک همین داده را در مرورگر از `useAuthStore` ی zustand و
// `api.get('/api/v1/...')` می‌خواند. این‌جا server component است و از
// `smart_org_db` می‌خواند — سشن next-auth تنها `workspaceId`/`membershipId` را
// دارد و نه jobTitle/واحدها (lib/auth.ts، `take: 1`).
import { db } from '@/lib/db'

export interface AccountData {
  user: {
    id: string
    fullName: string
    mobile: string
    email: string | null
    nationalCode: string | null
    isActive: boolean
    lastLoginAt: Date | null
    createdAt: Date
  }
  /** `null` برای حساب مدیریت پلتفرم که عضو هیچ محیط کاری نیست */
  membership: {
    id: string
    role: string
    jobTitle: string | null
    staffCode: string | null
    joinedAt: Date
    isActive: boolean
    units: { unit: string; isLead: boolean }[]
    workspace: {
      id: string
      name: string
      slug: string
      kind: string
      logoUrl: string | null
      deploymentKind: string
      isActive: boolean
      createdAt: Date
      businessCategoryName: string | null
    }
  } | null
}

/**
 * `membershipId` از سشن می‌آید. اگر سشن آن را نداشت (حساب مدیریت پلتفرم) یا
 * عضویت دیگر وجود نداشت، `membership` برابر `null` برمی‌گردد و صفحه‌ها
 * بخش‌های سازمانی را نشان نمی‌دهند — جای داده‌ی ساختگی.
 */
export async function loadAccount(
  userId: string,
  membershipId?: string,
): Promise<AccountData | null> {
  const user = await db.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      fullName: true,
      mobile: true,
      email: true,
      nationalCode: true,
      isActive: true,
      lastLoginAt: true,
      createdAt: true,
    },
  })
  if (!user) return null

  const membership = membershipId
    ? await db.membership.findFirst({
        // `userId` هم شرط است: یک `membershipId` دستکاری‌شده در سشن نباید
        // عضویت شخص دیگری را برگرداند.
        where: { id: membershipId, userId },
        select: {
          id: true,
          role: true,
          jobTitle: true,
          staffCode: true,
          joinedAt: true,
          isActive: true,
          units: { select: { unit: true, isLead: true }, orderBy: { unit: 'asc' } },
          workspace: {
            select: {
              id: true,
              name: true,
              slug: true,
              kind: true,
              logoUrl: true,
              deploymentKind: true,
              isActive: true,
              createdAt: true,
              businessCategory: { select: { nameFa: true, sector: true } },
            },
          },
        },
      })
    : null

  return {
    user,
    membership: membership
      ? {
          id: membership.id,
          role: membership.role,
          jobTitle: membership.jobTitle,
          staffCode: membership.staffCode,
          joinedAt: membership.joinedAt,
          isActive: membership.isActive,
          units: membership.units,
          workspace: {
            id: membership.workspace.id,
            name: membership.workspace.name,
            slug: membership.workspace.slug,
            kind: membership.workspace.kind,
            logoUrl: membership.workspace.logoUrl,
            deploymentKind: membership.workspace.deploymentKind,
            isActive: membership.workspace.isActive,
            createdAt: membership.workspace.createdAt,
            businessCategoryName: membership.workspace.businessCategory?.nameFa ?? null,
          },
        }
      : null,
  }
}
