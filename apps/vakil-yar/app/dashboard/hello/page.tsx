// این فایل جزو «ردپای» hello-module است، نه هسته — Next.js صفحات را فقط از app/
// می‌خواند، پس نمی‌تواند داخل lib/modules/hello-module/ باشد. حذف ماژول از
// lib/modules/registry.ts این فایل را نمی‌شکند (مستقل به requireAuth متکی است)،
// فقط دیگر در منو ظاهر نمی‌شود.
import { Container, Card, CardHeader, CardTitle, CardContent } from '@atlas/ui'
import { requireAuth } from '@/lib/current-user'

export default async function HelloModulePage() {
  await requireAuth()

  return (
    <Container className="py-5">
      <Card>
        <CardHeader>
          <CardTitle>ماژول نمونه</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            این صفحه فقط برای اثبات معماری ماژولار است — رجوع کنید به
            docs/vakil-yar/architecture/MODULES.md
          </p>
        </CardContent>
      </Card>
    </Container>
  )
}
