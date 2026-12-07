import { Container, Card, CardContent, CardHeader, CardTitle } from '@atlas/ui'

const sections: Record<string, { title: string; description: string }> = {
  guests: { title: 'میهمانان', description: 'مدیریت میهمانان و گروه‌های ثبت‌نام‌شده' },
  vehicles: { title: 'وسایل نقلیه', description: 'ثبت و مدیریت خودروهای گروه‌ها' },
  khadems: { title: 'خادمان', description: 'مدیریت خادمان و حضور و غیاب' },
  reception: { title: 'پذیرش', description: 'پذیرش میهمانان و صدور کارت' },
  gate: { title: 'تردد', description: 'ثبت ورود و خروج و اسکن کارت' },
  deposits: { title: 'امانات', description: 'ثبت و بازگشت امانات' },
  events: { title: 'دوره‌ها', description: 'ایجاد و مدیریت دوره‌های میزبانی' },
  reports: { title: 'گزارش دوره‌ها', description: 'گزارش‌های اجرایی و خروجی اطلاعات' },
  survey: { title: 'نظرسنجی', description: 'مدیریت موضوعات و نتایج نظرسنجی' },
  'khadem-departments': { title: 'بخش‌های خادمان', description: 'مدیریت ساختار و سرپرستان بخش‌ها' },
  users: { title: 'کاربران', description: 'مدیریت کاربران و سطح دسترسی ماژول' },
  settings: { title: 'تنظیمات', description: 'تنظیمات سامانه، پیامک و نظرسنجی' },
  tenants: { title: 'مجموعه‌ها', description: 'مدیریت مجموعه‌های قابل دسترس' },
}

export default async function HostingSectionPage({ params }: { params: Promise<{ section: string[] }> }) {
  const { section: path } = await params
  const section = sections[path[0]]
  if (!section) return <Container><Card><CardContent className="p-6">این مسیر در ماژول میزبان شناخته‌شده نیست.</CardContent></Card></Container>

  return (
    <Container>
      <Card>
        <CardHeader><CardTitle>{section.title}</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <p>{section.description}</p>
          <p className="rounded-md border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">صفحه و عملیات این بخش هنوز از Mizban منتقل نشده‌اند. برای انتقال کامل، schema و migration داده‌های میزبان باید به‌طور جداگانه در هستهٔ بنیاد رشد آماده و تأیید شوند.</p>
        </CardContent>
      </Card>
    </Container>
  )
}
