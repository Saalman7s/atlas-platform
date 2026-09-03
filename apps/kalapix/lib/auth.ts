import NextAuth from 'next-auth'
import { createAuthOptions } from '@atlas/auth'
import { db } from '@/lib/db'

// کالاپیکس OTP و سازمان ندارد — `createAuthOptions` هر دو را اختیاری می‌داند و
// provider مربوط به OTP وقتی `db.oTP` وجود نداشته باشد ۵۰۱ برمی‌گرداند، پس
// عملاً فقط ورود با رمز عبور فعال است.
export const authOptions = createAuthOptions({
  db: db as unknown as Parameters<typeof createAuthOptions>[0]['db'],
})

export default NextAuth(authOptions)
