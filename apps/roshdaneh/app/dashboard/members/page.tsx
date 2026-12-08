import { MembershipManager } from '@atlas/hosting'

export default function MembersPage() {
  return (
    <div className="container mx-auto max-w-5xl space-y-5 p-4 sm:p-6">
      <header>
        <h1 className="text-2xl font-semibold">اعضای سازمان</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          دسترسی اعضای سازمان جاری و نقش هر عضو را مدیریت کنید.
        </p>
      </header>
      <MembershipManager />
    </div>
  )
}
