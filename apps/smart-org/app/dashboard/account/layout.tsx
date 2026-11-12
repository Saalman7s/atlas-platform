// پوسته‌ی بخش «حساب کاربری» — سربرگ کاربر + نوار زبانه‌ها، دور همه‌ی
// صفحه‌های `/dashboard/account/**` (از جمله `security/` ی کارت ۱۵).
//
// Source: `~/projects/shaback/frontend/app/(protected)/account/layout.tsx`
// (`UserHero` + `PageNavbar` + children). upstream:
// vendor/metronic/metronic-tailwind-html-demos/dist/html/demo1/account/home/settings-plain.html
//
// drift ها از شبک، همه آگاهانه:
//  1) server component: نام و موبایل از `smart_org_db` می‌آید، نه از
//     `useAuthStore` ی zustand (قاعده‌ی کارت: fetch با الگوی این اپ).
//  2) `UserHero` و `UserAvatar` ی `@atlas/ui` به‌جای نسخه‌های شبک.
//  3) اطلاعات سربرگ: موبایل، نقش و نام محیط کاری — همه واقعی. ردیف‌های
//     «برند» و «کشور» ی شبک (`Luggage`/`MapPin` با متن ثابت) نیامدند: در شبک
//     هم ثابت و بی‌داده‌اند.
//  4) آواتار تصویری نیست: `User` ی این اپ ستون `avatarUrl` ندارد؛ `UserAvatar`
//     حروف اول نام را نشان می‌دهد. آپلود آواتار «به‌زودی» است (صفحه‌ی ویرایش).
import type { ReactNode } from 'react'
import { Container, UserAvatar, UserHero } from '@atlas/ui'
import { requireAuth } from '@/lib/current-user'
import { WORKSPACE_ROLE_LABELS } from '../org-chart/_strings'
import { AccountTabs } from './_components/account-tabs'
import { loadAccount } from './_components/load-account'

// داده‌ی حساب per-request است — cache ممنوع.
export const dynamic = 'force-dynamic'

const PLATFORM_ROLE_LABELS: Record<string, string> = {
  SUPER_ADMIN: 'مدیر ارشد پلتفرم',
  ADMIN: 'مدیر پلتفرم',
  SUPPORT: 'پشتیبانی پلتفرم',
}

export default async function AccountLayout({ children }: { children: ReactNode }) {
  const sessionUser = await requireAuth()
  const account = await loadAccount(sessionUser.id, sessionUser.membershipId)

  const name = account?.user.fullName ?? sessionUser.name
  const mobile = account?.user.mobile ?? sessionUser.mobile
  const email = account?.user.email ?? null

  const roleLabel = sessionUser.isPlatformAdmin
    ? (PLATFORM_ROLE_LABELS[sessionUser.platformRole ?? ''] ?? 'مدیر پلتفرم')
    : account?.membership
      ? (WORKSPACE_ROLE_LABELS[account.membership.role] ?? account.membership.role)
      : null

  return (
    <>
      <UserHero
        name={name}
        image={<UserAvatar name={name} size="xl" className="border-[3px] border-success rounded-full" />}
        info={[
          // فقط آنچه واقعاً داده دارد رندر می‌شود — ردیف خالی «—» نه.
          ...(account?.membership ? [{ label: account.membership.workspace.name, icon: 'bank' }] : []),
          ...(roleLabel ? [{ label: roleLabel, icon: 'user-tick' }] : []),
          ...(mobile ? [{ label: mobile, icon: 'phone' }] : []),
          ...(email ? [{ email }] : []),
        ]}
      />

      <Container>
        <AccountTabs />
      </Container>

      <Container className="space-y-5 pb-10">{children}</Container>
    </>
  )
}
