import { requireAuth } from '@/lib/current-user'

const ROLE_LABELS: Record<string, string> = {
  TRAINEE: 'وکیل کارآموز',
  INDEPENDENT: 'وکیل مستقل',
  SUPERVISOR: 'وکیل سرپرست',
  STAFF: 'کارمند',
}

export default async function DashboardPage() {
  const user = await requireAuth()

  return (
    <div className="container-fixed p-5">
      <div className="rounded-xl border border-border bg-card p-6">
        <h1 className="text-lg font-semibold text-foreground">
          خوش آمدید، {user.name}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          نقش: {ROLE_LABELS[user.roleKey] ?? user.roleKey} · طرح: {user.tier}
        </p>
        {/* TODO: ماژول‌های پرونده/تقویم/مالی در S1-D..S1-F اضافه می‌شوند */}
      </div>
    </div>
  )
}
