// «مهارت‌ها و برچسب‌ها» — Source: `~/projects/shaback/frontend/app/(protected)/
// account/home/profile/components/tags.tsx` (Card + Badge های مهارت، که در شبک
// هم زیر `ComingSoonOverlay` بود).
// upstream: vendor/metronic/metronic-tailwind-html-demos/dist/html/demo1/account/home/user-profile.html (`#tags`)
//
// `schema.prisma` ی این اپ هیچ مدلی برای مهارت یا برچسب کاربر ندارد و کارت
// صریح گفته migration نسازیم ⇒ همان UI با «به‌زودی» ی یکدست `@atlas/ui`،
// بدون برچسب نمونه. (شبک هشت برچسب ثابت نشان می‌داد؛ آن داده‌ی جعلی است.)
//
// TODO(smart-org account): مدل `MembershipSkill` (membershipId + label) یا
// ستون `skills Json` روی `Membership` لازم است؛ تا آن migration این کارت
// «به‌زودی» می‌ماند.
import { ComingSoon } from '@atlas/ui'

export function Skills() {
  return (
    <ComingSoon
      variant="card"
      icon="tag"
      title="مهارت‌ها و برچسب‌ها"
      description="برچسب‌های تخصص هر همکار، برای پیدا کردن آدم درست در سازمان و پیشنهاد خودکار مسئول وظیفه."
      bullets={[
        'برچسب تخصص روی هر عضویت',
        'جست‌وجوی همکار بر اساس مهارت',
        'پیشنهاد مسئول وظیفه بر اساس مهارت واحد',
      ]}
    />
  )
}
