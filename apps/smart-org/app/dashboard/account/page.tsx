// Source: `~/projects/shaback/frontend/app/(protected)/account/home/page.tsx`
// (همان `redirect` به صفحه‌ی پروفایل). drift: مسیر شبک `/account/home/profile`
// بود؛ این‌جا سطح `home/` حذف شد — بخش account ی این اپ یک سطح کم‌تر دارد.
import { redirect } from 'next/navigation'

export default function AccountIndexPage() {
  redirect('/dashboard/account/profile')
}
