// `/dashboard` is the post-login redirect target (`proxy.ts:17` sends every
// signed-in visit to `/login` here) but has no page of its own — this file is
// that redirect, nothing else.
//
// fixes-0821 کارت ۲ (۱۴۰۵/۰۸/۲۱): سعید تصمیم ۰۸/۱۴ را برگرداند — لاگین باید
// روی داشبورد فرود آید، نه گفتگو. دلیل: با ستون دوم بخش‌محور، فرود روی چت
// دیگر مزیتی نداشت؛ داشبورد نقطه‌ی شروع طبیعی‌تری است.
import { redirect } from 'next/navigation'

export default function DashboardIndexPage() {
  redirect('/dashboard/overview')
}
