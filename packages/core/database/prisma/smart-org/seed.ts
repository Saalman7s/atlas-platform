// seed — داده‌ی پایه‌ی smart-org.
//
// چرا این جداست از seed-demo.ts؟
// نصب on-prem (کارت ۱۱) فقط همین فایل را اجرا می‌کند. seed-demo.ts داده‌ی
// نمایشی است و هرگز روی سرور مشتری نباید بنشیند.
//
// اجرا: pnpm --filter @atlas/database db:seed:smart-org
// idempotent: هر بار اجرا وضعیت یکسانی می‌سازد (upsert).

import bcrypt from 'bcryptjs'
import { PrismaPg } from '@prisma/adapter-pg'
import {
  PrismaClient,
  WorkspaceKind,
  WorkspaceRole,
  OrgUnit,
} from '@prisma/smart-org-client'

const adapter = new PrismaPg({
  connectionString: process.env.SMART_ORG_DATABASE_URL,
})
const db = new PrismaClient({ adapter })

async function main() {
  console.log('🌱 Seeding smart-org database...')

  const MOBILE = '09120000001'
  const PASSWORD = 'atlas1234'
  const passwordHash = await bcrypt.hash(PASSWORD, 10)

  // ── کاربر پایه ─────────────────────────────────────────────
  const user = await db.user.upsert({
    where: { mobile: MOBILE },
    update: { fullName: 'مدیر آتیلیس', passwordHash },
    create: { mobile: MOBILE, fullName: 'مدیر آتیلیس', passwordHash },
  })

  // ── کاربر آزمایشی MEMBER + pmManager (card 20b) ────────────
  const SECRETARY_MOBILE = '09120000002'
  const secretaryHash = await bcrypt.hash(PASSWORD, 10)
  const secretary = await db.user.upsert({
    where: { mobile: SECRETARY_MOBILE },
    update: { fullName: 'منشی آزمایشی', passwordHash: secretaryHash },
    create: { mobile: SECRETARY_MOBILE, fullName: 'منشی آزمایشی', passwordHash: secretaryHash },
  })

  // ── رستهٔ شغلی پایه ────────────────────────────────────────
  const catWebAgency = await db.businessCategory.upsert({
    where: { key: 'WEB_AGENCY' },
    update: {},
    create: {
      key: 'WEB_AGENCY',
      nameFa: 'آژانس وب و دیجیتال',
      sector: 'SERVICE',
      enabledUnits: [
        'MANAGEMENT',
        'MARKETING',
        'SALES',
        'LEGAL',
        'FINANCE',
        'CONTENT',
        'TECH',
      ],
    },
  })

  await db.businessCategory.upsert({
    where: { key: 'NANO_INDUSTRY' },
    update: {},
    create: {
      key: 'NANO_INDUSTRY',
      nameFa: 'صنایع نانو و فناوری‌های نوین',
      sector: 'MANUFACTURING',
      enabledUnits: [
        'MANAGEMENT',
        'SALES',
        'LEGAL',
        'FINANCE',
        'HR',
        'TECH',
        'INFRASTRUCTURE',
        'PROCUREMENT',
        'INVENTORY',
        'PRODUCTION',
      ],
    },
  })

  // ── انواع سند (مرکزی — per-platform, نه per-workspace) ─────
  //
  // قاعدهٔ حقوقی (بخش ۷-۴ سند استخراج):
  //   renderTemplate = "contract"  ←  قرارداد · پیوست/الحاقیه · صورتجلسه · نامه · تسویه
  //   renderTemplate = "sales"     ←  پیشنهاد · پیش‌فاکتور · فاکتور · گزارش · پرونده طرف
  const documentTypes: {
    key: string
    nameFa: string
    unit: OrgUnit
    partyRoles: object
    renderTemplate: string
    requiresNumber: boolean
  }[] = [
    {
      key: 'PROPOSAL',
      nameFa: 'پیشنهاد / پروپوزال',
      unit: OrgUnit.SALES,
      renderTemplate: 'sales',
      requiresNumber: true,
      partyRoles: [
        { key: 'CLIENT', nameFa: 'مشتری', min: 1, max: 1, mustApprove: false },
        { key: 'CONTRACTOR', nameFa: 'مجری', min: 1, max: 1, mustApprove: false },
      ],
    },
    {
      key: 'CONTRACT',
      nameFa: 'قرارداد',
      unit: OrgUnit.LEGAL,
      renderTemplate: 'contract',
      requiresNumber: true,
      partyRoles: [
        { key: 'CLIENT', nameFa: 'کارفرما', min: 1, max: 1, mustApprove: true },
        { key: 'CONTRACTOR', nameFa: 'مجری', min: 1, max: 1, mustApprove: true },
      ],
    },
    {
      key: 'ADDENDUM',
      nameFa: 'پیوست / الحاقیه',
      unit: OrgUnit.LEGAL,
      renderTemplate: 'contract',
      requiresNumber: true,
      partyRoles: [
        { key: 'CLIENT', nameFa: 'کارفرما', min: 1, max: 1, mustApprove: true },
        { key: 'CONTRACTOR', nameFa: 'مجری', min: 1, max: 1, mustApprove: true },
      ],
    },
    {
      key: 'LETTER',
      nameFa: 'نامه',
      unit: OrgUnit.MANAGEMENT,
      renderTemplate: 'contract',
      requiresNumber: true,
      partyRoles: [
        { key: 'RECIPIENT', nameFa: 'گیرنده', min: 1, max: 5, mustApprove: false },
        { key: 'SENDER', nameFa: 'فرستنده', min: 1, max: 1, mustApprove: false },
      ],
    },
    {
      key: 'PRE_INVOICE',
      nameFa: 'پیش‌فاکتور',
      unit: OrgUnit.FINANCE,
      renderTemplate: 'sales',
      requiresNumber: true,
      partyRoles: [
        { key: 'CLIENT', nameFa: 'خریدار', min: 1, max: 1, mustApprove: false },
        { key: 'CONTRACTOR', nameFa: 'فروشنده', min: 1, max: 1, mustApprove: false },
      ],
    },
    {
      key: 'REPORT',
      nameFa: 'گزارش',
      unit: OrgUnit.MANAGEMENT,
      renderTemplate: 'sales',
      requiresNumber: false,
      partyRoles: [
        { key: 'RECIPIENT', nameFa: 'گیرنده', min: 1, max: 5, mustApprove: false },
      ],
    },
    {
      key: 'SETTLEMENT',
      nameFa: 'تسویه‌حساب',
      unit: OrgUnit.FINANCE,
      renderTemplate: 'contract',
      requiresNumber: true,
      partyRoles: [
        { key: 'CLIENT', nameFa: 'کارفرما', min: 1, max: 1, mustApprove: true },
        { key: 'CONTRACTOR', nameFa: 'مجری', min: 1, max: 1, mustApprove: true },
      ],
    },
    {
      key: 'MINUTES',
      nameFa: 'صورتجلسه',
      unit: OrgUnit.MANAGEMENT,
      renderTemplate: 'contract',
      requiresNumber: true,
      partyRoles: [
        { key: 'PARTICIPANT', nameFa: 'شرکت‌کننده', min: 2, max: 10, mustApprove: true },
      ],
    },
    {
      key: 'INVOICE',
      nameFa: 'فاکتور / صورت‌وضعیت',
      unit: OrgUnit.FINANCE,
      renderTemplate: 'sales',
      requiresNumber: true,
      partyRoles: [
        { key: 'CLIENT', nameFa: 'خریدار', min: 1, max: 1, mustApprove: false },
        { key: 'CONTRACTOR', nameFa: 'فروشنده', min: 1, max: 1, mustApprove: false },
      ],
    },
    {
      key: 'PARTY_DOSSIER',
      nameFa: 'پرونده طرف',
      unit: OrgUnit.CUSTOMER,
      renderTemplate: 'sales',
      requiresNumber: false,
      partyRoles: [
        { key: 'SUBJECT', nameFa: 'موضوع پرونده', min: 1, max: 1, mustApprove: false },
      ],
    },
  ]

  for (const dt of documentTypes) {
    await db.documentType.upsert({
      where: { key: dt.key },
      update: {
        nameFa: dt.nameFa,
        unit: dt.unit,
        partyRoles: dt.partyRoles,
        renderTemplate: dt.renderTemplate,
        requiresNumber: dt.requiresNumber,
      },
      create: {
        key: dt.key,
        nameFa: dt.nameFa,
        unit: dt.unit,
        partyRoles: dt.partyRoles,
        renderTemplate: dt.renderTemplate,
        requiresNumber: dt.requiresNumber,
      },
    })
  }

  const dtProposal = await db.documentType.findUniqueOrThrow({ where: { key: 'PROPOSAL' } })
  const dtContract = await db.documentType.findUniqueOrThrow({ where: { key: 'CONTRACT' } })
  const dtPreInvoice = await db.documentType.findUniqueOrThrow({ where: { key: 'PRE_INVOICE' } })

  // ── قالب‌های seedOnOnboarding برای WEB_AGENCY ──────────────
  const templates: {
    key: string
    nameFa: string
    documentTypeId: string
    body: string
    fieldsSchema: object
  }[] = [
    {
      key: 'web-agency-proposal-v1',
      nameFa: 'پروپوزال استاندارد آژانس وب',
      documentTypeId: dtProposal.id,
      body: `# پروپوزال {{clientName}}

**تاریخ:** {{date}}
**کد پیگیری:** {{proposalCode}}

## معرفی

آتیلیس یک آژانس دیجیتال متخصص در طراحی و توسعهٔ سامانه‌های نرم‌افزاری، طراحی وب و
خدمات بازاریابی دیجیتال است.

## شرح خدمات پیشنهادی

{{servicesDescription}}

## جدول زمانی

{{timeline}}

## شرایط مالی

{{financialTerms}}

## شرایط پرداخت

{{paymentTerms}}
`,
      fieldsSchema: [
        { key: 'clientName', label: 'نام مشتری', type: 'text', required: true },
        { key: 'date', label: 'تاریخ پیشنهاد', type: 'date', required: true },
        { key: 'proposalCode', label: 'کد پیگیری', type: 'text', required: false },
        { key: 'servicesDescription', label: 'شرح خدمات', type: 'textarea', required: true },
        { key: 'timeline', label: 'جدول زمانی', type: 'textarea', required: false },
        { key: 'financialTerms', label: 'شرایط مالی', type: 'textarea', required: true },
        { key: 'paymentTerms', label: 'شرایط پرداخت', type: 'textarea', required: true },
      ],
    },
    {
      key: 'web-agency-contract-v1',
      nameFa: 'قرارداد استاندارد آژانس وب',
      documentTypeId: dtContract.id,
      body: `# قرارداد طراحی و توسعهٔ وب

**شمارهٔ قرارداد:** {{contractNumber}}
**تاریخ:** {{date}}

## طرفین قرارداد

**کارفرما:** {{clientFullName}} — {{clientNationalId}}
**مجری:** شرکت آتیلیس

## موضوع قرارداد

{{subject}}

## مدت قرارداد

{{duration}}

## مبلغ قرارداد

مبلغ کل: {{totalAmount}} ریال

## شرایط پرداخت

{{paymentSchedule}}

## تعهدات طرفین

{{obligations}}

## شرایط فسخ

{{terminationClauses}}
`,
      fieldsSchema: [
        { key: 'contractNumber', label: 'شماره قرارداد', type: 'text', required: true },
        { key: 'date', label: 'تاریخ', type: 'date', required: true },
        { key: 'clientFullName', label: 'نام کامل کارفرما', type: 'text', required: true },
        { key: 'clientNationalId', label: 'شناسه ملی کارفرما', type: 'text', required: true },
        { key: 'subject', label: 'موضوع قرارداد', type: 'textarea', required: true },
        { key: 'duration', label: 'مدت قرارداد', type: 'text', required: true },
        { key: 'totalAmount', label: 'مبلغ کل (ریال)', type: 'number', required: true },
        { key: 'paymentSchedule', label: 'جدول پرداخت', type: 'textarea', required: true },
        { key: 'obligations', label: 'تعهدات', type: 'textarea', required: false },
        { key: 'terminationClauses', label: 'شرایط فسخ', type: 'textarea', required: false },
      ],
    },
    {
      key: 'web-agency-pre-invoice-v1',
      nameFa: 'پیش‌فاکتور استاندارد آژانس وب',
      documentTypeId: dtPreInvoice.id,
      body: `# پیش‌فاکتور

**شماره:** {{invoiceNumber}}
**تاریخ:** {{date}}
**اعتبار:** ۱۵ روز از تاریخ صدور

## خریدار

{{clientName}} — {{clientNationalId}}

## اقلام

{{lineItems}}

## جمع کل

{{totalAmount}} ریال
`,
      fieldsSchema: [
        { key: 'invoiceNumber', label: 'شماره', type: 'text', required: true },
        { key: 'date', label: 'تاریخ', type: 'date', required: true },
        { key: 'clientName', label: 'نام خریدار', type: 'text', required: true },
        { key: 'clientNationalId', label: 'شناسه ملی', type: 'text', required: false },
        { key: 'lineItems', label: 'اقلام', type: 'textarea', required: true },
        { key: 'totalAmount', label: 'مبلغ کل (ریال)', type: 'number', required: true },
      ],
    },
  ]

  for (const t of templates) {
    const tpl = await db.template.upsert({
      where: { key: t.key },
      update: {
        nameFa: t.nameFa,
        body: t.body,
        fieldsSchema: t.fieldsSchema,
      },
      create: {
        key: t.key,
        nameFa: t.nameFa,
        documentTypeId: t.documentTypeId,
        body: t.body,
        fieldsSchema: t.fieldsSchema,
      },
    })

    // اتصال قالب به رستهٔ WEB_AGENCY با seedOnOnboarding=true
    await db.businessCategoryTemplate.upsert({
      where: {
        businessCategoryId_templateId: {
          businessCategoryId: catWebAgency.id,
          templateId: tpl.id,
        },
      },
      update: { seedOnOnboarding: true },
      create: {
        businessCategoryId: catWebAgency.id,
        templateId: tpl.id,
        sortOrder: templates.indexOf(t),
        seedOnOnboarding: true,
      },
    })
  }

  // ── محیط‌های کاری ───────────────────────────────────────────
  const orgWorkspace = await db.workspace.upsert({
    where: { slug: 'aatilis' },
    update: { name: 'آتیلیس' },
    create: {
      name: 'آتیلیس',
      slug: 'aatilis',
      kind: WorkspaceKind.ORGANIZATION,
      businessCategoryId: catWebAgency.id,
    },
  })

  const personalWorkspace = await db.workspace.upsert({
    where: { slug: 'personal-admin' },
    update: {},
    create: {
      name: 'کارگاه شخصی مدیر',
      slug: 'personal-admin',
      kind: WorkspaceKind.PERSONAL,
    },
  })

  // ── عضویت‌ها ────────────────────────────────────────────────
  await db.membership.upsert({
    where: { userId_workspaceId: { userId: user.id, workspaceId: orgWorkspace.id } },
    update: {},
    create: {
      userId: user.id,
      workspaceId: orgWorkspace.id,
      role: WorkspaceRole.OWNER,
      staffCode: 'ATL-01',
      jobTitle: 'مدیرعامل',
    },
  })

  await db.membership.upsert({
    where: { userId_workspaceId: { userId: user.id, workspaceId: personalWorkspace.id } },
    update: {},
    create: {
      userId: user.id,
      workspaceId: personalWorkspace.id,
      role: WorkspaceRole.MEMBER,
    },
  })

  // ── عضویت منشی آزمایشی در آتیلیس با pmManager=true ─────────
  await db.membership.upsert({
    where: { userId_workspaceId: { userId: secretary.id, workspaceId: orgWorkspace.id } },
    update: { pmManager: true },
    create: {
      userId: secretary.id,
      workspaceId: orgWorkspace.id,
      role: WorkspaceRole.MEMBER,
      pmManager: true,
      staffCode: 'ATL-02',
      jobTitle: 'منشی',
    },
  })

  // ── چاپ اطلاعات ورود ────────────────────────────────────────
  console.log('')
  console.log('✅ Seed complete!')
  console.log('')
  console.log('   🔑 شماره موبایل : ' + MOBILE)
  console.log('   🔑 رمز عبور     : ' + PASSWORD)
  console.log('   🔑 منشی آزمایشی: ' + SECRETARY_MOBILE + ' / ' + PASSWORD + ' (MEMBER + pmManager)')
  console.log('')
  console.log('   محیط‌های کاری ساخته‌شده:')
  console.log('     - آتیلیس (ORGANIZATION, OWNER)')
  console.log('     - کارگاه شخصی مدیر (PERSONAL, MEMBER)')
  console.log('     - آتیلیس (ORGANIZATION, MEMBER + pmManager) ← منشی آزمایشی')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(() => db.$disconnect())
