'use client'

import { useCurrentUser } from '@/hooks/use-current-user'
import { Card } from '@/components/ui/card'

const ROLE_LABELS: Record<string, string> = {
  SUPER_ADMIN: 'مدیر ارشد سامانه',
  ADMIN: 'مدیر',
  OPERATOR: 'اپراتور',
  SUPPLIER: 'فروشگاه',
  ORGANIZATION_ADMIN: 'مدیر سازمان',
  PERSONNEL: 'پرسنل',
}

export function WelcomeCard() {
  const { user } = useCurrentUser()

  return (
    <Card className="p-6 bg-gradient-to-l from-primary/5 to-transparent border-primary/20">
      <div className="flex flex-col gap-1">
        <h2 className="text-xl font-bold text-foreground">
          سلام {user?.name ?? '...'} 👋
        </h2>
        <p className="text-muted-foreground text-sm">
          به سامانه مدیریت اعتبارات خوش آمدید
        </p>
        <div className="flex flex-wrap gap-4 mt-3 text-sm">
          <div className="flex items-center gap-1.5">
            <span className="text-muted-foreground">نقش:</span>
            <span className="font-medium text-primary">
              {ROLE_LABELS[user?.role ?? ''] ?? user?.role}
            </span>
          </div>
          {user?.organizationId && (
            <div className="flex items-center gap-1.5">
              <span className="text-muted-foreground">سازمان:</span>
              <span className="font-medium">{user.organizationId}</span>
            </div>
          )}
        </div>
      </div>
    </Card>
  )
}
