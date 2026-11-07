'use client'

import { useQuery } from '@tanstack/react-query'
import { KeenIcon, UserHero } from '@atlas/ui'

const roleLabels: Record<string, string> = {
  SUPER_ADMIN: 'مدیر ارشد',
  ADMIN: 'مدیر',
  OPERATOR: 'اپراتور',
  SUPPLIER: 'فروشگاه',
  ORGANIZATION_ADMIN: 'مدیر سازمان',
  PERSONNEL: 'پرسنل',
}

// هرو بالای «پروفایل من» — همان UserHero هرو صفحه‌ی personnel/[id]، با آیکن پیش‌فرض کاربر (نه حروف اول)
export function ProfileHero({ name, phone, role }: { name: string; phone: string | null; role: string }) {
  // همان کوئری منوی هدر (کش مشترک) — فقط برای پرسنل: سهامدار یا پرسنل
  const { data: membership } = useQuery({
    queryKey: ['auth', 'membership'],
    queryFn: async () => {
      const res = await fetch('/api/auth/membership')
      return res.json()
    },
    enabled: role === 'PERSONNEL',
    staleTime: 5 * 60_000,
  })
  const roleLabel =
    role === 'PERSONNEL' ? (membership?.isShareholder ? 'سهامدار' : 'پرسنل') : (roleLabels[role] ?? role)

  return (
    <UserHero
      name={name}
      badges={[{ label: 'نقش', value: roleLabel }]}
      image={
        <div className="flex size-[100px] items-center justify-center rounded-full bg-muted text-muted-foreground ring-4 ring-background">
          <KeenIcon icon="user" className="text-5xl" />
        </div>
      }
      info={phone ? [{ label: phone, icon: 'phone' }] : []}
    />
  )
}
