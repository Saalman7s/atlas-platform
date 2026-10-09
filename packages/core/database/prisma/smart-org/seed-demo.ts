// seed-demo — داده‌ی «نمایش به کارفرما / دمو» برای smart-org.
//
// چرا جدا از seed.ts؟ seed.ts فقط داده‌ی پایه می‌سازد و روی سرور مشتری اجرا می‌شود.
// این فایل داده‌ی نمایشی می‌سازد و هرگز روی production اجرا نمی‌شود.
//
// ⚠️ هرگز روی NODE_ENV=production اجرا نشود.
// ⚠️ کاربر/محیط کاری/عضویت پایه را دست نمی‌زند.
// فقط داده‌ی عملیاتی را پاک و از نو می‌سازد.
//
// اجرا: pnpm --filter @atlas/database db:seed:demo:smart-org

import { PrismaPg } from '@prisma/adapter-pg'
import {
  PrismaClient,
  LeadStage,
  InstallmentStatus,
  ExpenseCategory,
  PartyKind,
  PartyTier,
  DocumentStatus,
  Sensitivity,
} from '@prisma/smart-org-client'

const adapter = new PrismaPg({
  connectionString: process.env.SMART_ORG_DATABASE_URL,
})
const db = new PrismaClient({ adapter })

// تاریخ با افست تهران — بدون این، رشتهٔ بدون TZ در UTC خوانده می‌شود و ساعت در UI
// ۳:۳۰ به جلو می‌رود
const d = (iso: string) =>
  new Date(iso.includes('T') ? `${iso}+03:30` : `${iso}T09:00:00+03:30`)

// مبلغ ریال — BigInt. هنگام log کردن از .toString() استفاده کن چون BigInt سریال نمی‌شود.
const rials = (toman: number): bigint => BigInt(toman) * 10n

async function main() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('seed-demo روی production اجرا نمی‌شود.')
  }

  // ── دریافت داده‌ی پایه (seed.ts باید قبلاً اجرا شده باشد) ──
  const orgWorkspace = await db.workspace.findUnique({ where: { slug: 'aatilis' } })
  if (!orgWorkspace) {
    throw new Error('محیط کاری آتیلیس پیدا نشد — اول db:seed:smart-org را اجرا کن.')
  }

  const membership = await db.membership.findFirst({
    where: { workspaceId: orgWorkspace.id },
  })
  if (!membership) {
    throw new Error('عضویتی برای محیط کاری آتیلیس پیدا نشد — اول db:seed:smart-org را اجرا کن.')
  }

  const dtProposal = await db.documentType.findUniqueOrThrow({ where: { key: 'PROPOSAL' } })
  const dtContract = await db.documentType.findUniqueOrThrow({ where: { key: 'CONTRACT' } })

  // ── پاک‌سازی داده‌ی عملیاتی قبلی (فقط همین محیط کاری) ─────
  console.log('🧹 پاک‌کردن داده‌ی عملیاتی قبلی محیط کاری آتیلیس...')

  // ترتیب مهم است چون FK constraint داریم
  await db.expense.deleteMany({ where: { workspaceId: orgWorkspace.id } })
  await db.lead.deleteMany({ where: { workspaceId: orgWorkspace.id } })

  // پاک کردن اسناد از طریق حذف DocumentParty‌ها (cascade روی Document تعریف شده)
  const docs = await db.document.findMany({
    where: { createdByWorkspaceId: orgWorkspace.id },
    select: { id: true },
  })
  const docIds = docs.map((d) => d.id)

  if (docIds.length > 0) {
    // installment و lineItem به document cascade دارند
    // party هم cascade دارد پس document حذف‌پذیر است
    await db.document.deleteMany({ where: { id: { in: docIds } } })
  }

  // پاک کردن partyهایی که به این workspace تعلق دارند
  await db.party.deleteMany({ where: { ownerWorkspaceId: orgWorkspace.id } })

  // ── طرف‌های (Party) نمایشی ──────────────────────────────────
  console.log('🏢 طرف‌های قرارداد...')

  const parties = await Promise.all([
    db.party.create({
      data: {
        ownerWorkspaceId: orgWorkspace.id,
        kind: PartyKind.LEGAL_ENTITY,
        displayName: 'شرکت اندیشمندان نانو فن‌آور نوین صنعت وارش',
        legalName: 'شرکت اندیشمندان نانو فن‌آور نوین صنعت وارش (سهامی خاص)',
        registrationNo: '834920',
        nationalId: '14003895421',
        phone: '05138210000',
        primaryContactName: 'سعید موسوی',
        primaryContactPhone: '09151234567',
        primaryChannel: 'eitaa',
        sensitivity: Sensitivity.CONFIDENTIAL,
      },
    }),
    db.party.create({
      data: {
        ownerWorkspaceId: orgWorkspace.id,
        kind: PartyKind.LEGAL_ENTITY,
        displayName: 'مؤسسه آموزشی نوین مهر',
        legalName: 'مؤسسه آموزشی نوین مهر (غیرانتفاعی)',
        registrationNo: '291044',
        nationalId: '10380441567',
        phone: '05138770000',
        primaryContactName: 'زهرا کریمی',
        primaryContactPhone: '09121112233',
        primaryChannel: 'bale',
        sensitivity: Sensitivity.CONFIDENTIAL,
      },
    }),
    db.party.create({
      data: {
        ownerWorkspaceId: orgWorkspace.id,
        kind: PartyKind.NATURAL_PERSON,
        displayName: 'رضا محمودیان',
        nationalId: '0923456789',
        phone: '09153334455',
        primaryChannel: 'eitaa',
        sensitivity: Sensitivity.CONFIDENTIAL,
      },
    }),
    db.party.create({
      data: {
        ownerWorkspaceId: orgWorkspace.id,
        kind: PartyKind.LEGAL_ENTITY,
        displayName: 'شرکت پیشگامان فناوری اطلاعات شرق',
        legalName: 'شرکت پیشگامان فناوری اطلاعات شرق (با مسئولیت محدود)',
        registrationNo: '123456',
        nationalId: '10380991234',
        phone: '05138330000',
        primaryContactName: 'امیر تقوی',
        primaryContactPhone: '09159876543',
        primaryChannel: 'rubika',
        sensitivity: Sensitivity.CONFIDENTIAL,
      },
    }),
    db.party.create({
      data: {
        ownerWorkspaceId: orgWorkspace.id,
        kind: PartyKind.GOVERNMENT,
        displayName: 'دانشگاه فردوسی مشهد',
        nationalId: '14002123456',
        phone: '05138800000',
        primaryContactName: 'دفتر حقوقی',
        primaryContactPhone: '05138800100',
        sensitivity: Sensitivity.INTERNAL,
      },
    }),
  ])

  const [partyVarash, partyNovinkehr, partyMahmoudi, partyPishgaman, partyUni] = parties

  // ── لیدها (۱۸ لید روی stage و source های مختلف) ─────────────
  console.log('📊 لیدها...')

  const leadsData: {
    rawName: string
    rawPhone?: string
    source: string
    sourceDetail?: string
    stage: LeadStage
    estimatedValue?: bigint
    note?: string
    partyId?: string
  }[] = [
    // NEW
    { rawName: 'شرکت آریا پلیمر', source: 'divar', sourceDetail: 'آگهی طراحی سایت دیوار', stage: LeadStage.NEW, estimatedValue: rials(8_000_000) },
    { rawName: 'مهدی زمانی', rawPhone: '09123334455', source: 'eitaa_channel', stage: LeadStage.NEW, estimatedValue: rials(3_000_000) },
    { rawName: 'سمیه اکبری', rawPhone: '09359876543', source: 'rubika_channel', stage: LeadStage.NEW },
    // CONTACTED
    { rawName: 'شرکت آذرین صنعت', source: 'exhibition', sourceDetail: 'نمایشگاه ایران تلکام ۱۴۰۵', stage: LeadStage.CONTACTED, estimatedValue: rials(25_000_000), note: 'تماس اول ۱۴۰۵/۰۷/۰۳ — منتظر جواب مدیر فنی' },
    { rawName: 'دکتر علی‌نژاد', rawPhone: '09111223344', source: 'inbound_call', stage: LeadStage.CONTACTED, estimatedValue: rials(12_000_000) },
    { rawName: 'کلینیک پوست و مو نگار', source: 'referral', sourceDetail: 'معرفی از وارش', stage: LeadStage.CONTACTED },
    // QUALIFIED
    { rawName: 'مؤسسه آموزشی نوین مهر', source: 'referral', stage: LeadStage.QUALIFIED, estimatedValue: rials(45_000_000), partyId: partyNovinkehr.id, note: 'لید تبدیل به طرف شد — پیشنهاد در حال آماده‌سازی' },
    { rawName: 'شرکت پیشگامان فناوری', source: 'partner', stage: LeadStage.QUALIFIED, estimatedValue: rials(80_000_000), partyId: partyPishgaman.id },
    { rawName: 'دانشگاه فردوسی مشهد', source: 'inbound_call', stage: LeadStage.QUALIFIED, estimatedValue: rials(120_000_000), partyId: partyUni.id, note: 'سامانهٔ مدیریت طرح‌های پژوهشی' },
    // PROPOSED
    { rawName: 'رضا محمودیان', source: 'divar', stage: LeadStage.PROPOSED, estimatedValue: rials(6_500_000), partyId: partyMahmoudi.id },
    { rawName: 'شرکت اندیشمندان نانو وارش', source: 'referral', stage: LeadStage.PROPOSED, estimatedValue: rials(210_000_000), partyId: partyVarash.id },
    // NEGOTIATING
    { rawName: 'هتل پارسیان آزادی', source: 'exhibition', sourceDetail: 'اکسپو دیجیتال مارکتینگ', stage: LeadStage.NEGOTIATING, estimatedValue: rials(55_000_000), note: 'مذاکره روی مدت و مبلغ — پیش‌نویس قرارداد ارسال شده' },
    { rawName: 'شرکت توسعه ساز ایرانیان', source: 'inbound_call', stage: LeadStage.NEGOTIATING, estimatedValue: rials(35_000_000) },
    // WON
    { rawName: 'شرکت نانو وارش', source: 'referral', stage: LeadStage.WON, estimatedValue: rials(210_000_000), partyId: partyVarash.id },
    { rawName: 'مؤسسه نوین مهر', source: 'partner', stage: LeadStage.WON, estimatedValue: rials(45_000_000), partyId: partyNovinkehr.id },
    // LOST
    { rawName: 'شرکت صبا الکترونیک', source: 'divar', stage: LeadStage.LOST, estimatedValue: rials(15_000_000), note: 'بودجه کافی نداشت' },
    { rawName: 'طاها رستاخیز', rawPhone: '09153456789', source: 'rubika_channel', stage: LeadStage.LOST, note: 'پروژه منتفی شد' },
    { rawName: 'مرکز درمانی آرامش', source: 'eitaa_channel', stage: LeadStage.LOST, note: 'با آژانس رقیب قرارداد بست' },
  ]

  const createdLeads = await Promise.all(
    leadsData.map((l) =>
      db.lead.create({
        data: {
          workspaceId: orgWorkspace.id,
          ownerMembershipId: membership.id,
          rawName: l.rawName,
          rawPhone: l.rawPhone,
          source: l.source,
          sourceDetail: l.sourceDetail,
          stage: l.stage,
          estimatedValue: l.estimatedValue,
          partyId: l.partyId,
          note: l.note,
        },
      }),
    ),
  )
  console.log(`   ${createdLeads.length} لید ساخته شد`)

  // ── اسناد (۵ پیشنهاد + ۲ قرارداد) ──────────────────────────
  console.log('📄 اسناد...')

  // پیشنهاد ۱ — مؤسسه آموزشی نوین مهر
  const prop1 = await db.document.create({
    data: {
      documentTypeId: dtProposal.id,
      createdByWorkspaceId: orgWorkspace.id,
      stewardWorkspaceId: orgWorkspace.id,
      number: '14050101',
      title: 'پروپوزال طراحی سایت مؤسسه آموزشی نوین مهر',
      status: DocumentStatus.FINALIZED,
      issuedOn: d('2026-09-01'),
      totalAmount: rials(45_000_000),
      body: `# پروپوزال طراحی سایت مؤسسه آموزشی نوین مهر

## شرح خدمات
طراحی و توسعهٔ وب‌سایت آموزشی با قابلیت ثبت‌نام آنلاین، پنل مدیریت دوره‌ها و سامانهٔ پرداخت آنلاین.

## جدول زمانی
۶۰ روز کاری از تاریخ عقد قرارداد.

## مبلغ
۴۵٬۰۰۰٬۰۰۰ تومان — پرداخت در دو مرحله.
`,
      fields: {},
      sensitivity: Sensitivity.CONFIDENTIAL,
    },
  })

  await db.documentParty.create({
    data: {
      documentId: prop1.id,
      partyId: partyNovinkehr.id,
      roleKey: 'CLIENT',
      tier: PartyTier.EXTERNAL_MINIMAL,
      state: 'APPROVED',
    },
  })
  await db.documentParty.create({
    data: {
      documentId: prop1.id,
      workspaceId: orgWorkspace.id,
      roleKey: 'CONTRACTOR',
      tier: PartyTier.PLATFORM,
      state: 'APPROVED',
    },
  })

  // پیشنهاد ۲ — وارش
  const prop2 = await db.document.create({
    data: {
      documentTypeId: dtProposal.id,
      createdByWorkspaceId: orgWorkspace.id,
      stewardWorkspaceId: orgWorkspace.id,
      number: '14050102',
      title: 'پروپوزال سامانهٔ مدیریت سازمانی وارش',
      status: DocumentStatus.FINALIZED,
      issuedOn: d('2026-09-05'),
      totalAmount: rials(210_000_000),
      body: `# پروپوزال سامانهٔ مدیریت سازمانی وارش

## شرح خدمات
پیاده‌سازی سامانهٔ جامع مدیریت اسناد، CRM و مدیریت پروژه برای شرکت وارش.

## جدول زمانی
فاز ۱: ۹۰ روز — فاز ۲: ۶۰ روز

## مبلغ
۲۱۰٬۰۰۰٬۰۰۰ تومان در چهار مرحله.
`,
      fields: {},
      sensitivity: Sensitivity.CONFIDENTIAL,
    },
  })

  await db.documentParty.create({
    data: {
      documentId: prop2.id,
      partyId: partyVarash.id,
      roleKey: 'CLIENT',
      tier: PartyTier.EXTERNAL_MINIMAL,
      state: 'APPROVED',
    },
  })
  await db.documentParty.create({
    data: {
      documentId: prop2.id,
      workspaceId: orgWorkspace.id,
      roleKey: 'CONTRACTOR',
      tier: PartyTier.PLATFORM,
      state: 'APPROVED',
    },
  })

  // پیشنهاد ۳ — پیشگامان فناوری (IN_REVIEW)
  const prop3 = await db.document.create({
    data: {
      documentTypeId: dtProposal.id,
      createdByWorkspaceId: orgWorkspace.id,
      stewardWorkspaceId: orgWorkspace.id,
      title: 'پروپوزال توسعهٔ اپ موبایل پیشگامان فناوری',
      status: DocumentStatus.IN_REVIEW,
      issuedOn: d('2026-09-15'),
      totalAmount: rials(80_000_000),
      body: `# پروپوزال توسعهٔ اپ موبایل پیشگامان فناوری

## شرح خدمات
طراحی و توسعهٔ اپلیکیشن موبایل (Android + iOS) با React Native.

## مدت
۱۲۰ روز کاری.

## مبلغ
۸۰٬۰۰۰٬۰۰۰ تومان.
`,
      fields: {},
      sensitivity: Sensitivity.CONFIDENTIAL,
    },
  })

  await db.documentParty.create({
    data: {
      documentId: prop3.id,
      partyId: partyPishgaman.id,
      roleKey: 'CLIENT',
      tier: PartyTier.EXTERNAL_MINIMAL,
      state: 'PENDING',
    },
  })
  await db.documentParty.create({
    data: {
      documentId: prop3.id,
      workspaceId: orgWorkspace.id,
      roleKey: 'CONTRACTOR',
      tier: PartyTier.PLATFORM,
      state: 'APPROVED',
    },
  })

  // پیشنهاد ۴ — دانشگاه فردوسی (DRAFT)
  const prop4 = await db.document.create({
    data: {
      documentTypeId: dtProposal.id,
      createdByWorkspaceId: orgWorkspace.id,
      stewardWorkspaceId: orgWorkspace.id,
      title: 'پروپوزال سامانهٔ مدیریت طرح‌های پژوهشی دانشگاه فردوسی',
      status: DocumentStatus.DRAFT,
      totalAmount: rials(120_000_000),
      body: `# پروپوزال سامانهٔ مدیریت طرح‌های پژوهشی

## خلاصه
طراحی سامانه‌ای برای ثبت، پیگیری و گزارش‌دهی طرح‌های پژوهشی دانشگاه.

## مدت
۱۸۰ روز کاری.
`,
      fields: {},
      sensitivity: Sensitivity.CONFIDENTIAL,
    },
  })

  await db.documentParty.create({
    data: {
      documentId: prop4.id,
      partyId: partyUni.id,
      roleKey: 'CLIENT',
      tier: PartyTier.EXTERNAL_MINIMAL,
      state: 'PENDING',
    },
  })
  await db.documentParty.create({
    data: {
      documentId: prop4.id,
      workspaceId: orgWorkspace.id,
      roleKey: 'CONTRACTOR',
      tier: PartyTier.PLATFORM,
      state: 'APPROVED',
    },
  })

  // پیشنهاد ۵ — رضا محمودیان (FINALIZED)
  const prop5 = await db.document.create({
    data: {
      documentTypeId: dtProposal.id,
      createdByWorkspaceId: orgWorkspace.id,
      stewardWorkspaceId: orgWorkspace.id,
      number: '14050103',
      title: 'پروپوزال طراحی هویت بصری رضا محمودیان',
      status: DocumentStatus.FINALIZED,
      issuedOn: d('2026-09-20'),
      totalAmount: rials(6_500_000),
      body: `# پروپوزال طراحی هویت بصری

## خدمات
لوگو، کارت ویزیت، سربرگ، کاتالوگ دیجیتال.

## مبلغ
۶٬۵۰۰٬۰۰۰ تومان.
`,
      fields: {},
      sensitivity: Sensitivity.CONFIDENTIAL,
    },
  })

  await db.documentParty.create({
    data: {
      documentId: prop5.id,
      partyId: partyMahmoudi.id,
      roleKey: 'CLIENT',
      tier: PartyTier.EXTERNAL_MINIMAL,
      state: 'APPROVED',
    },
  })
  await db.documentParty.create({
    data: {
      documentId: prop5.id,
      workspaceId: orgWorkspace.id,
      roleKey: 'CONTRACTOR',
      tier: PartyTier.PLATFORM,
      state: 'APPROVED',
    },
  })

  // قرارداد ۱ — وارش (FINALIZED با اقساط)
  const contract1 = await db.document.create({
    data: {
      documentTypeId: dtContract.id,
      createdByWorkspaceId: orgWorkspace.id,
      stewardWorkspaceId: orgWorkspace.id,
      number: '14050201',
      title: 'قرارداد توسعهٔ سامانهٔ مدیریت سازمانی وارش',
      status: DocumentStatus.FINALIZED,
      issuedOn: d('2026-09-10'),
      totalAmount: rials(210_000_000),
      finalizedAt: d('2026-09-10'),
      body: `# قرارداد توسعهٔ سامانهٔ مدیریت سازمانی وارش

## طرفین
کارفرما: شرکت اندیشمندان نانو فن‌آور نوین صنعت وارش
مجری: آتیلیس

## موضوع
پیاده‌سازی سامانهٔ جامع مدیریت اسناد، CRM و مدیریت پروژه.

## مبلغ کل
۲۱۰٬۰۰۰٬۰۰۰ تومان

## شرایط پرداخت
پرداخت در چهار مرحله — پیش‌پرداخت ۳۰٪، تحویل فاز ۱ ۳۰٪، تحویل فاز ۲ ۲۵٪، راه‌اندازی ۱۵٪.
`,
      fields: {},
      sensitivity: Sensitivity.CONFIDENTIAL,
    },
  })

  await db.documentParty.create({
    data: {
      documentId: contract1.id,
      partyId: partyVarash.id,
      roleKey: 'CLIENT',
      tier: PartyTier.EXTERNAL_MINIMAL,
      state: 'APPROVED',
      approvalRequired: true,
    },
  })
  await db.documentParty.create({
    data: {
      documentId: contract1.id,
      workspaceId: orgWorkspace.id,
      roleKey: 'CONTRACTOR',
      tier: PartyTier.PLATFORM,
      state: 'APPROVED',
      approvalRequired: true,
    },
  })

  // اقساط قرارداد وارش
  const c1total = rials(210_000_000)
  const installmentsContract1 = [
    { seq: 1, amount: c1total * 30n / 100n, dueOn: d('2026-09-10'), status: InstallmentStatus.PAID, paidOn: d('2026-09-10'), paidAmount: c1total * 30n / 100n, reason: 'پیش‌پرداخت ۳۰٪', milestone: 'امضای قرارداد' },
    { seq: 2, amount: c1total * 30n / 100n, dueOn: d('2026-10-15'), status: InstallmentStatus.PAID, paidOn: d('2026-10-12'), paidAmount: c1total * 30n / 100n, reason: 'تحویل فاز ۱ ۳۰٪', milestone: 'تحویل طرح و اولیه و تأیید UI' },
    { seq: 3, amount: c1total * 25n / 100n, dueOn: d('2026-08-20'), status: InstallmentStatus.OVERDUE, reason: 'تحویل فاز ۲ ۲۵٪', milestone: 'تحویل کد فاز ۲ و تست' },
    { seq: 4, amount: c1total * 15n / 100n, dueOn: d('2026-09-30'), status: InstallmentStatus.PENDING, reason: 'راه‌اندازی نهایی ۱۵٪', milestone: 'راه‌اندازی روی سرور مشتری' },
  ]

  for (const inst of installmentsContract1) {
    await db.installment.create({
      data: {
        documentId: contract1.id,
        seq: inst.seq,
        amount: inst.amount,
        dueOn: inst.dueOn,
        status: inst.status,
        paidOn: inst.paidOn,
        paidAmount: inst.paidAmount,
        reason: inst.reason,
        milestone: inst.milestone,
      },
    })
  }

  // قرارداد ۲ — مؤسسه نوین مهر (FINALIZED با اقساط)
  const contract2 = await db.document.create({
    data: {
      documentTypeId: dtContract.id,
      createdByWorkspaceId: orgWorkspace.id,
      stewardWorkspaceId: orgWorkspace.id,
      number: '14050202',
      title: 'قرارداد طراحی سایت مؤسسه آموزشی نوین مهر',
      status: DocumentStatus.FINALIZED,
      issuedOn: d('2026-09-12'),
      totalAmount: rials(45_000_000),
      finalizedAt: d('2026-09-12'),
      body: `# قرارداد طراحی سایت مؤسسه آموزشی نوین مهر

## طرفین
کارفرما: مؤسسه آموزشی نوین مهر
مجری: آتیلیس

## موضوع
طراحی و توسعهٔ وب‌سایت آموزشی.

## مبلغ کل
۴۵٬۰۰۰٬۰۰۰ تومان

## شرایط پرداخت
۵۰٪ پیش‌پرداخت، ۵۰٪ تحویل.
`,
      fields: {},
      sensitivity: Sensitivity.CONFIDENTIAL,
    },
  })

  await db.documentParty.create({
    data: {
      documentId: contract2.id,
      partyId: partyNovinkehr.id,
      roleKey: 'CLIENT',
      tier: PartyTier.EXTERNAL_MINIMAL,
      state: 'APPROVED',
      approvalRequired: true,
    },
  })
  await db.documentParty.create({
    data: {
      documentId: contract2.id,
      workspaceId: orgWorkspace.id,
      roleKey: 'CONTRACTOR',
      tier: PartyTier.PLATFORM,
      state: 'APPROVED',
      approvalRequired: true,
    },
  })

  // اقساط قرارداد نوین مهر
  const c2total = rials(45_000_000)
  const installmentsContract2 = [
    { seq: 1, amount: c2total / 2n, dueOn: d('2026-09-12'), status: InstallmentStatus.PAID, paidOn: d('2026-09-12'), paidAmount: c2total / 2n, reason: 'پیش‌پرداخت ۵۰٪', milestone: 'امضای قرارداد' },
    { seq: 2, amount: c2total / 2n, dueOn: d('2026-08-01'), status: InstallmentStatus.OVERDUE, reason: 'تحویل نهایی ۵۰٪', milestone: 'تحویل سایت و آموزش' },
  ]

  for (const inst of installmentsContract2) {
    await db.installment.create({
      data: {
        documentId: contract2.id,
        seq: inst.seq,
        amount: inst.amount,
        dueOn: inst.dueOn,
        status: inst.status,
        paidOn: inst.paidOn,
        paidAmount: inst.paidAmount,
        reason: inst.reason,
        milestone: inst.milestone,
      },
    })
  }

  // ── هزینه‌ها (۳ ردیف — ت۲۱) ──────────────────────────────────
  console.log('💸 هزینه‌ها...')

  await db.expense.createMany({
    data: [
      {
        workspaceId: orgWorkspace.id,
        category: ExpenseCategory.INFRASTRUCTURE,
        title: 'هزینهٔ سرور VPS برای استقرار وارش',
        amount: rials(8_500_000),
        incurredOn: d('2026-09-01'),
        recordedByMembershipId: membership.id,
        documentId: contract1.id,
        note: 'سرور ۸ core / ۳۲ GB — ۶ ماه پیش‌پرداخت',
      },
      {
        workspaceId: orgWorkspace.id,
        category: ExpenseCategory.AI_USAGE,
        title: 'مصرف Claude API — ماه مهر ۱۴۰۵',
        amount: rials(3_200_000),
        incurredOn: d('2026-10-01'),
        recordedByMembershipId: membership.id,
        note: 'مجموع مصرف Claude API برای همهٔ پروژه‌های فعال',
      },
      {
        workspaceId: orgWorkspace.id,
        category: ExpenseCategory.THIRD_PARTY,
        title: 'خرید پلاگین WooCommerce برای سایت نوین مهر',
        amount: rials(1_800_000),
        incurredOn: d('2026-09-14'),
        recordedByMembershipId: membership.id,
        documentId: contract2.id,
        note: 'پلاگین ثبت‌نام آنلاین دوره — لایسنس یک ساله',
      },
    ],
  })

  // ── خلاصهٔ نهایی ────────────────────────────────────────────
  const counts = {
    leads: await db.lead.count({ where: { workspaceId: orgWorkspace.id } }),
    documents: await db.document.count({ where: { createdByWorkspaceId: orgWorkspace.id } }),
    installments: await db.installment.count({
      where: { document: { createdByWorkspaceId: orgWorkspace.id } },
    }),
    expenses: await db.expense.count({ where: { workspaceId: orgWorkspace.id } }),
  }

  console.log('')
  console.log('✅ Seed demo کامل شد!')
  console.log('')
  console.log(`   لید: ${counts.leads} ردیف`)
  console.log(`   سند: ${counts.documents} ردیف (5 پیشنهاد + 2 قرارداد)`)
  console.log(`   قسط: ${counts.installments} ردیف`)
  console.log(`   هزینه: ${counts.expenses} ردیف`)
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(() => db.$disconnect())
