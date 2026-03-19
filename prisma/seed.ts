import { PrismaClient, Role, OrganizationType, CreditStatus, ContractType, ContractStatus, TransactionType } from '@prisma/client';
import { createHash } from 'crypto';

const db = new PrismaClient();

// Simple password hash (use bcrypt in production)
function hashPassword(password: string): string {
  return createHash('sha256').update(password).digest('hex');
}

async function main() {
  console.log('🌱 Seeding database...');

  // 1. Organizations
  const org1 = await db.organization.upsert({
    where: { code: 'ORG-001' },
    update: {},
    create: {
      code: 'ORG-001',
      name: 'شرکت فناوری آینده',
      type: OrganizationType.PRIVATE,
      address: 'تهران، خیابان ولیعصر، پلاک ۱۲۵',
      phone: '02188001234',
      maxCredit: 500_000_000,
      currentCredit: 0,
    },
  });

  const org2 = await db.organization.upsert({
    where: { code: 'ORG-002' },
    update: {},
    create: {
      code: 'ORG-002',
      name: 'سازمان توسعه ملی',
      type: OrganizationType.GOVERNMENT,
      address: 'تهران، میدان آزادی، ساختمان مرکزی',
      phone: '02166005678',
      maxCredit: 1_000_000_000,
      currentCredit: 0,
    },
  });

  // 2. Users
  const password = hashPassword('Etebar@1404');

  const adminUser = await db.user.upsert({
    where: { email: 'admin@etebar.ir' },
    update: {},
    create: {
      email: 'admin@etebar.ir',
      name: 'مدیر سیستم',
      password,
      role: Role.SUPER_ADMIN,
    },
  });

  await db.user.upsert({
    where: { email: 'ali.ahmadi@etebar.ir' },
    update: {},
    create: {
      email: 'ali.ahmadi@etebar.ir',
      phone: '09121001001',
      name: 'علی احمدی',
      password,
      role: Role.ADMIN,
      organizationId: org1.id,
    },
  });

  await db.user.upsert({
    where: { email: 'fatemeh.rezaei@etebar.ir' },
    update: {},
    create: {
      email: 'fatemeh.rezaei@etebar.ir',
      phone: '09132002002',
      name: 'فاطمه رضایی',
      password,
      role: Role.OPERATOR,
      organizationId: org2.id,
    },
  });

  await db.user.upsert({
    where: { email: 'hosein.mohammadi@etebar.ir' },
    update: {},
    create: {
      email: 'hosein.mohammadi@etebar.ir',
      phone: '09153003003',
      name: 'حسین محمدی',
      password,
      role: Role.SUPPLIER,
    },
  });

  // 3. Suppliers
  const sup1 = await db.supplier.upsert({
    where: { code: 'SUP-001' },
    update: {},
    create: {
      code: 'SUP-001',
      name: 'فروشگاه زنجیره‌ای رفاه',
      category: 'لوازم خانگی',
      phone: '02144001234',
      address: 'تهران، بلوار کشاورز، پلاک ۸۷',
      commissionRate: 5.0,
    },
  });

  const sup2 = await db.supplier.upsert({
    where: { code: 'SUP-002' },
    update: {},
    create: {
      code: 'SUP-002',
      name: 'دیجی‌کالا مارکت',
      category: 'الکترونیک',
      phone: '02177002345',
      address: 'تهران، شهرک غرب، فاز ۳',
      commissionRate: 3.0,
    },
  });

  // 4. Personnel
  const personnel = [
    { nationalCode: '0012345678', firstName: 'رضا', lastName: 'کریمی', phone: '09121111111', org: org1, maxCredit: 30_000_000 },
    { nationalCode: '0023456789', firstName: 'مریم', lastName: 'حسینی', phone: '09132222222', org: org1, maxCredit: 25_000_000 },
    { nationalCode: '0034567890', firstName: 'امیر', lastName: 'نجفی', phone: '09143333333', org: org1, maxCredit: 50_000_000 },
    { nationalCode: '0045678901', firstName: 'زهرا', lastName: 'موسوی', phone: '09154444444', org: org2, maxCredit: 20_000_000 },
    { nationalCode: '0056789012', firstName: 'داود', lastName: 'صادقی', phone: '09165555555', org: org2, maxCredit: 40_000_000 },
  ];

  const createdPersonnel = [];
  for (const p of personnel) {
    const person = await db.personnel.upsert({
      where: { nationalCode_organizationId: { nationalCode: p.nationalCode, organizationId: p.org.id } },
      update: {},
      create: {
        nationalCode: p.nationalCode,
        firstName: p.firstName,
        lastName: p.lastName,
        phone: p.phone,
        organizationId: p.org.id,
        maxCredit: p.maxCredit,
      },
    });
    createdPersonnel.push(person);
  }

  // 5. Sample Credits
  const credit1 = await db.credit.create({
    data: {
      personnelId: createdPersonnel[0].id,
      organizationId: org1.id,
      supplierId: sup1.id,
      amount: 15_000_000,
      status: CreditStatus.APPROVED,
      approvedById: adminUser.id,
      approvedAt: new Date(),
      expiresAt: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000),
      description: 'اعتبار خرید لوازم خانگی - رضا کریمی',
    },
  });

  await db.creditTransaction.create({
    data: {
      creditId: credit1.id,
      amount: 15_000_000,
      type: TransactionType.ALLOCATE,
      description: 'تخصیص اولیه اعتبار',
    },
  });

  await db.credit.create({
    data: {
      personnelId: createdPersonnel[1].id,
      organizationId: org1.id,
      supplierId: sup2.id,
      amount: 20_000_000,
      status: CreditStatus.PENDING,
      description: 'درخواست اعتبار خرید الکترونیک - مریم حسینی',
    },
  });

  await db.credit.create({
    data: {
      personnelId: createdPersonnel[3].id,
      organizationId: org2.id,
      amount: 10_000_000,
      status: CreditStatus.REJECTED,
      description: 'درخواست اعتبار رد شده - زهرا موسوی',
    },
  });

  // 6. Sample Contract
  await db.contract.create({
    data: {
      organizationId: org1.id,
      supplierId: sup1.id,
      type: ContractType.ORGANIZATION,
      title: 'قرارداد همکاری فروشگاه رفاه با شرکت فناوری آینده',
      startDate: new Date('2025-01-01'),
      endDate: new Date('2025-12-31'),
      status: ContractStatus.ACTIVE,
      terms: 'شرایط قرارداد طبق توافق‌نامه مورخ ۱۴۰۴/۱/۱',
    },
  });

  console.log('✅ Seed complete!');
  console.log(`   Organizations: 2`);
  console.log(`   Users: 4`);
  console.log(`   Suppliers: 2`);
  console.log(`   Personnel: ${createdPersonnel.length}`);
  console.log(`   Credits: 3`);
  console.log(`   Contracts: 1`);
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => db.$disconnect());
