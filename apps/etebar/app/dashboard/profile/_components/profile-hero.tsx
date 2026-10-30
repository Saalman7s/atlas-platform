import { KeenIcon, UserHero } from '@atlas/ui'

const roleLabels: Record<string, string> = {
  SUPER_ADMIN: 'مدیر ارشد',
  ADMIN: 'مدیر',
  OPERATOR: 'اپراتور',
  SUPPLIER: 'فروشگاه',
  ORGANIZATION_ADMIN: 'مدیر سازمان',
  PERSONNEL: 'پرسنل / سهامدار',
}

// هرو بالای «پروفایل من» — همان UserHero هرو صفحه‌ی personnel/[id]، با آیکن پیش‌فرض کاربر (نه حروف اول)
export function ProfileHero({ name, phone, role }: { name: string; phone: string | null; role: string }) {
  return (
    <UserHero
      name={name}
      badges={[{ label: 'نقش', value: roleLabels[role] ?? role }]}
      image={
        <div className="flex size-[100px] items-center justify-center rounded-full bg-muted text-muted-foreground ring-4 ring-background">
          <KeenIcon icon="user" className="text-5xl" />
        </div>
      }
      info={phone ? [{ label: phone, icon: 'phone' }] : []}
    />
  )
}
