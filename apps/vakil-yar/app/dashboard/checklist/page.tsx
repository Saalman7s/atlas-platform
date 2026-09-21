// چک‌لیست اقدامات — S1-L. منطق واقعی در lib/checklist/checklist-service.ts؛ این فایل
// فقط دیدپذیری صفحه را می‌گیرد و داده‌ی اولیه را برای کامپوننت کلاینت آماده می‌کند
// (الگو دقیقاً از app/dashboard/cases/page.tsx کپی شده).
import { PageShell } from '@atlas/ui'
import { requireAuth, requireTenantPage, can } from '@/lib/current-user'
import { listAssignedChecklist, listPersonalChecklist } from '@/lib/checklist/checklist-service'
import { listCasesForUser } from '@/lib/case/case-service'
import { listTrainees } from '@/lib/team/team-service'
import { ChecklistPanel } from './components/checklist-panel'
import { forbidden } from 'next/navigation'

export const metadata = { title: 'چک‌لیست اقدامات' }

export default async function ChecklistPage() {
  await requireAuth()
  const { user, tenantId } = await requireTenantPage()

  // این صفحه دو مخاطب دارد: سرپرست (task.manage) و کارآموز (checklist.manage). کسی که
  // هیچ‌کدام را ندارد (وکیل مستقل، سرپرست پایه) اصلاً نباید وارد شود — همان الگوی
  // requireCapability در app/dashboard/staff/page.tsx، با این تفاوت که اینجا OR دو
  // قابلیت است، پس با can() دستی چک می‌شود نه requireCapability تک‌قابلیتی.
  // نکته‌ی مالکیت: آیتم منوی «چک‌لیست اقدامات» در config/menu.ts (خط ۴۸) فعلاً
  // permissions ندارد یعنی وکیل مستقل/سرپرست پایه هم آن را در سایدبار می‌بینند و به
  // همین FORBIDDEN می‌خورند. config/menu.ts مال نشست A است — در گزارش پایان کار آمده.
  const [canManageTasks, canManageChecklist] = await Promise.all([
    can(user, 'task.manage'),
    can(user, 'checklist.manage'),
  ])
  if (!canManageTasks && !canManageChecklist) forbidden()

  const [assigned, personal, cases, trainees] = await Promise.all([
    listAssignedChecklist(user, tenantId),
    listPersonalChecklist(user, tenantId),
    listCasesForUser(user, tenantId),
    canManageTasks ? listTrainees(user, tenantId) : Promise.resolve([]),
  ])

  return (
    <PageShell
      title="چک‌لیست اقدامات"
      description="اقدامات تعریف‌شده برای کارآموزان، درصد پیشرفت و درصد عقب‌ماندگی — یک عدد، در هر دو پنل"
    >
      <ChecklistPanel
        initialAssigned={assigned}
        initialPersonal={personal}
        canManageTasks={canManageTasks}
        canManageChecklist={canManageChecklist}
        cases={cases.map((c) => ({ id: c.id, caseNumber: c.caseNumber, subject: c.subject }))}
        trainees={trainees.map((t) => ({ id: t.id, fullName: t.user.fullName }))}
      />
    </PageShell>
  )
}
