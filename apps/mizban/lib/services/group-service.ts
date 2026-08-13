import { db, CardStatus, PersonStatus, MealSlot } from '@/lib/db'
import type { AddMemberValues, CreateGroupValues, RegisterMemberValues, UpdatePersonValues } from '@/lib/validations/reception'
import type { AddVehicleValues } from '@/lib/validations/vehicle'
import { returnDepositsForPersons } from '@/lib/services/deposit-service'

/**
 * BR-14: بعد از خروج کامل، کارتِ فرد (اگر داشت) باید آزاد/باطل شود وگرنه همچنان ASSIGNED می‌ماند
 * و می‌تواند در Gate اسکن شود — امنیت: کارتِ فرد خارج‌شده دیگر قابل استفاده نیست.
 */
async function releaseCardsForPersons(tx: Parameters<Parameters<typeof db.$transaction>[0]>[0], personIds: string[]) {
  if (personIds.length === 0) return
  await tx.card.updateMany({
    where: { personId: { in: personIds }, status: CardStatus.ASSIGNED },
    data: { status: CardStatus.RETURNED, returnedAt: new Date(), personId: null },
  })
}

export async function findGroupByNationalCode(tenantId: string, eventId: string, nationalCode: string) {
  const supervisor = await db.person.findFirst({
    where: { tenantId, eventId, nationalCode, isSupervisor: true },
    include: {
      group: {
        include: {
          supervisor: { include: { card: true } },
          members: { include: { card: true } },
          vehicles: { orderBy: { createdAt: 'asc' } },
        },
      },
    },
  })
  return supervisor?.group ?? null
}

/**
 * BR-01/BR-02: کد ملی سرپرست الزامی و در هر دوره یکتاست؛ اسکن تکراری باید قبل از این تابع
 * با findGroupByNationalCode بررسی شده باشد. گروه و سرپرست در یک تراکنش ساخته می‌شوند
 * چون Group.supervisorId فقط بعد از ساخت Person قابل تنظیم است.
 */
export async function createGroupWithSupervisor(
  tenantId: string,
  eventId: string,
  createdById: string,
  data: CreateGroupValues,
  status: PersonStatus = PersonStatus.ADMITTED
) {
  return db.$transaction(async (tx) => {
    const last = await tx.group.findFirst({
      where: { tenantId, eventId },
      orderBy: { code: 'desc' },
      select: { code: true },
    })
    const code = (last?.code ?? 0) + 1

    const group = await tx.group.create({
      data: {
        tenantId,
        eventId,
        code,
        createdById,
        entryDate: data.entryDate ? new Date(data.entryDate) : null,
        entrySlot: data.entrySlot ?? null,
        exitDate: data.exitDate ? new Date(data.exitDate) : null,
        exitSlot: data.exitSlot ?? null,
      },
    })

    const supervisor = await tx.person.create({
      data: {
        tenantId,
        eventId,
        groupId: group.id,
        firstName: data.firstName,
        lastName: data.lastName,
        nationalCode: data.nationalCode,
        gender: data.gender,
        ageGroup: data.ageGroup,
        mobile: data.mobile,
        province: data.province || null,
        city: data.city || null,
        address: data.address || null,
        idDocType: data.idDocType,
        isSupervisor: true,
        status,
        createdById,
      },
    })

    const updated = await tx.group.update({
      where: { id: group.id },
      data: { supervisorId: supervisor.id },
      include: {
        supervisor: { include: { card: true } },
        members: { include: { card: true } },
        vehicles: { orderBy: { createdAt: 'asc' } },
      },
    })

    return updated
  })
}

/**
 * جبرانِ شکست مراحل بعد از createGroupWithSupervisor (عکس/اعضا/خودرو) در فرم ثبت‌نام عمومی —
 * چون آن مراحل خارج از تراکنش createGroupWithSupervisor اجرا می‌شوند، اگر یکی شکست بخورد باید
 * گروهِ نیمه‌ساخته پاک شود وگرنه هم داده‌ی یتیم می‌ماند و هم کد ملی برای تلاش دوباره قفل می‌شود.
 */
export async function deleteGroupCompletely(tenantId: string, eventId: string, groupId: string) {
  await db.$transaction(async (tx) => {
    await tx.vehicle.deleteMany({ where: { tenantId, eventId, groupId } })
    await tx.person.deleteMany({ where: { tenantId, eventId, groupId } })
    await tx.group.deleteMany({ where: { id: groupId, tenantId, eventId } })
  })
}

function vehicleCreateData(v: AddVehicleValues) {
  return v.type === 'CAR'
    ? {
        type: 'CAR' as const,
        carLeftDigits: v.carLeftDigits,
        carLetter: v.carLetter,
        carRightDigits: v.carRightDigits,
        carRegionCode: v.carRegionCode,
        note: v.note || null,
      }
    : {
        type: 'MOTORCYCLE' as const,
        motoTopDigits: v.motoTopDigits,
        motoBottomDigits: v.motoBottomDigits,
        note: v.note || null,
      }
}

/**
 * ویرایش یک ثبت‌نام آنلاین که هنوز REGISTERED است (پیش از پذیرش در محل) — فرم عمومی ثبت‌نام
 * با زدن مجدد کد ملی. کد ملی سرپرست (کلید جست‌وجو) تغییر نمی‌کند. اعضا و خودروها به‌جای
 * merge کردن، جایگزین می‌شوند چون در این مرحله (پیش از پذیرش) هنوز کارت/تردد/امانتی به آن‌ها
 * متصل نشده و بازسازی کامل از روی فرم ساده‌ترین راه صحیح نگه‌داشتن لیست است.
 */
export async function updateRegisteredGroup(
  tenantId: string,
  eventId: string,
  groupId: string,
  createdById: string,
  supervisorData: Omit<CreateGroupValues, 'nationalCode'>,
  members: RegisterMemberValues[],
  vehicles: AddVehicleValues[]
) {
  return db.$transaction(async (tx) => {
    const group = await tx.group.findFirst({ where: { id: groupId, tenantId, eventId }, include: { supervisor: true } })
    if (!group?.supervisorId || !group.supervisor) throw new Error('NOT_FOUND: ثبت‌نامی یافت نشد')
    if (group.supervisor.status !== PersonStatus.REGISTERED && group.supervisor.status !== PersonStatus.TENTATIVE) {
      throw new Error('این ثبت‌نام قبلاً پذیرش شده و دیگر از این فرم قابل ویرایش نیست')
    }

    await tx.person.update({
      where: { id: group.supervisorId },
      data: {
        firstName: supervisorData.firstName,
        lastName: supervisorData.lastName,
        gender: supervisorData.gender,
        ageGroup: supervisorData.ageGroup,
        mobile: supervisorData.mobile,
        province: supervisorData.province || null,
        city: supervisorData.city || null,
        address: supervisorData.address || null,
        idDocType: supervisorData.idDocType,
      },
    })

    await tx.group.update({
      where: { id: groupId },
      data: {
        entryDate: supervisorData.entryDate ? new Date(supervisorData.entryDate) : null,
        entrySlot: supervisorData.entrySlot ?? null,
        exitDate: supervisorData.exitDate ? new Date(supervisorData.exitDate) : null,
        exitSlot: supervisorData.exitSlot ?? null,
      },
    })

    await tx.person.deleteMany({ where: { tenantId, eventId, groupId, isSupervisor: false } })
    for (const member of members) {
      await tx.person.create({
        data: {
          tenantId,
          eventId,
          groupId,
          firstName: member.firstName,
          lastName: member.lastName,
          nationalCode: member.nationalCode,
          gender: member.gender,
          ageGroup: member.ageGroup,
          relationToSupervisor: member.relationToSupervisor || null,
          mobile: member.mobile || null,
          isSupervisor: false,
          status: PersonStatus.REGISTERED,
          createdById,
        },
      })
    }

    await tx.vehicle.deleteMany({ where: { tenantId, eventId, groupId } })
    for (const vehicle of vehicles) {
      await tx.vehicle.create({ data: { tenantId, eventId, groupId, createdById, ...vehicleCreateData(vehicle) } })
    }

    return tx.group.findFirst({
      where: { id: groupId },
      include: {
        supervisor: { include: { card: true } },
        members: { include: { card: true }, orderBy: { createdAt: 'asc' } },
        vehicles: { orderBy: { createdAt: 'asc' } },
      },
    })
  })
}

export async function getGroupOrThrow(tenantId: string, eventId: string, groupId: string) {
  const group = await db.group.findFirst({ where: { id: groupId, tenantId, eventId } })
  if (!group) throw new Error('گروه یافت نشد')
  return group
}

export async function getGroupDetail(tenantId: string, eventId: string, groupId: string) {
  return db.group.findFirst({
    where: { id: groupId, tenantId, eventId },
    include: {
      supervisor: { include: { card: true } },
      members: { include: { card: true }, orderBy: { createdAt: 'asc' } },
      vehicles: { orderBy: { createdAt: 'asc' } },
    },
  })
}

export async function findPersonByNationalCode(tenantId: string, eventId: string, nationalCode: string) {
  return db.person.findFirst({ where: { tenantId, eventId, nationalCode } })
}

/**
 * ویرایش بازه‌ی ورود/خروجِ اعلامیِ گروه از صفحه‌ی مدیریت — مستقل از وضعیت پذیرش (بر خلاف
 * updateRegisteredGroup که فقط پیش از پذیرش قابل استفاده است، این تابع همیشه در دسترس ادمین است).
 */
export async function updateGroupSchedule(
  tenantId: string,
  eventId: string,
  groupId: string,
  data: { entryDate: string; entrySlot: MealSlot; exitDate: string; exitSlot: MealSlot }
) {
  await getGroupOrThrow(tenantId, eventId, groupId)
  await db.group.update({
    where: { id: groupId },
    data: {
      entryDate: new Date(data.entryDate),
      entrySlot: data.entrySlot,
      exitDate: new Date(data.exitDate),
      exitSlot: data.exitSlot,
    },
  })
  return getGroupDetail(tenantId, eventId, groupId)
}

/**
 * برای پیش‌پرکردن فرم پذیرش/ثبت‌نام: آخرین رکورد فرد با همان کد ملی در هر دوره‌ای از همان
 * مستأجر (نه فقط دوره‌ی جاری). یکتایی کد ملی طبق BR-02 فقط per-event است؛ این تابع صرفاً
 * برای prefill استفاده می‌شود و رکورد جدیدی در دوره‌ی جاری همچنان ساخته خواهد شد.
 */
export async function findLatestPersonAcrossEvents(tenantId: string, nationalCode: string) {
  return db.person.findFirst({
    where: { tenantId, nationalCode },
    orderBy: { createdAt: 'desc' },
  })
}

/**
 * BR-03: زیر ۱۰ سال ثبت می‌شود ولی در مرحله‌ی صدور کارت نادیده گرفته می‌شود (این‌جا فقط ثبت است).
 */
export async function addMemberToGroup(
  tenantId: string,
  eventId: string,
  createdById: string,
  data: AddMemberValues,
  status: PersonStatus = PersonStatus.ADMITTED
) {
  return db.person.create({
    data: {
      tenantId,
      eventId,
      groupId: data.groupId,
      firstName: data.firstName,
      lastName: data.lastName,
      nationalCode: data.nationalCode || null,
      gender: data.gender,
      ageGroup: data.ageGroup,
      relationToSupervisor: data.relationToSupervisor || null,
      mobile: data.mobile || null,
      isSupervisor: false,
      status,
      createdById,
    },
  })
}

/**
 * پذیرش گروهی که با ثبت‌نام آنلاین ساخته شده: سرپرست و همه‌ی اعضای REGISTERED به ADMITTED
 * تبدیل می‌شوند. در صورت وجود supervisorUpdates (ویرایش فیلدهای سرپرست هنگام تایید)، همان‌جا اعمال می‌شود.
 */
export async function admitGroup(
  tenantId: string,
  eventId: string,
  groupId: string,
  supervisorUpdates?: Partial<UpdatePersonValues>
) {
  return db.$transaction(async (tx) => {
    const group = await tx.group.findFirst({ where: { id: groupId, tenantId, eventId } })
    if (!group) throw new Error('گروه یافت نشد')

    if (supervisorUpdates && group.supervisorId) {
      await tx.person.update({ where: { id: group.supervisorId }, data: supervisorUpdates })
    }

    await tx.person.updateMany({
      where: { tenantId, eventId, groupId, status: { in: [PersonStatus.REGISTERED, PersonStatus.TENTATIVE] } },
      data: { status: PersonStatus.ADMITTED },
    })

    // BUG FIX: باید از tx بخونیم نه db — چون db یک کانکشن جدا از تراکنش است و تا commit نشدن
    // تراکنش، تغییرات بالا را نمی‌بیند (خروجی قبلاً همیشه وضعیت قدیم/pre-admit را برمی‌گرداند).
    return tx.group.findFirst({
      where: { id: groupId, tenantId, eventId },
      include: {
        supervisor: { include: { card: true } },
        members: { include: { card: true }, orderBy: { createdAt: 'asc' } },
        vehicles: { orderBy: { createdAt: 'asc' } },
      },
    })
  })
}

/**
 * تغییر «قطعی/مردد» بودن ثبت‌نامِ هنوز پذیرش‌نشده — روی کل گروه اعمال می‌شود (سرپرست + همه‌ی
 * اعضایی که هنوز REGISTERED/TENTATIVE‌اند)، نه فقط سرپرست؛ چون ورود/خروج و ظرفیت مکان به‌صورت
 * گروهی رزرو می‌شود، مردد/قطعی‌بودن هم باید یک‌دست روی کل گروه باشد.
 */
export async function updateGroupRegistrationStatus(
  tenantId: string,
  eventId: string,
  groupId: string,
  status: typeof PersonStatus.REGISTERED | typeof PersonStatus.TENTATIVE
) {
  await getGroupOrThrow(tenantId, eventId, groupId)
  await db.person.updateMany({
    where: { tenantId, eventId, groupId, status: { in: [PersonStatus.REGISTERED, PersonStatus.TENTATIVE] } },
    data: { status },
  })
  return getGroupDetail(tenantId, eventId, groupId)
}

/**
 * لغو کامل ثبت‌نامِ یک گروهِ هنوز پذیرش‌نشده (سرپرست + همه‌ی اعضای REGISTERED/TENTATIVE) —
 * نسخه‌ی گروهی cancelPerson، برای وقتی کل گروه (نه یک عضو خاص) باید از لیست ثبت‌نامی‌ها و
 * ظرفیت مکان خارج شود. کد ملی همه پاک می‌شود تا امکان ثبت‌نام دوباره با همان کد ملی باشد.
 */
export async function cancelGroupRegistration(tenantId: string, eventId: string, groupId: string) {
  await getGroupOrThrow(tenantId, eventId, groupId)
  const members = await db.person.findMany({
    where: { tenantId, eventId, groupId, status: { in: [PersonStatus.REGISTERED, PersonStatus.TENTATIVE] } },
    select: { id: true },
  })
  if (members.length === 0) throw new Error('این گروه ثبت‌نام قابل‌لغوی ندارد')

  await db.$transaction(async (tx) => {
    await tx.person.updateMany({
      where: { id: { in: members.map((m) => m.id) } },
      data: { status: PersonStatus.CANCELLED, cancelledAt: new Date(), nationalCode: null },
    })
    await releaseCardsForPersons(tx, members.map((m) => m.id))
  })
  return getGroupDetail(tenantId, eventId, groupId)
}

export async function exitPerson(tenantId: string, eventId: string, personId: string, returnedById: string) {
  const person = await db.person.findFirst({ where: { id: personId, tenantId, eventId } })
  if (!person) throw new Error('NOT_FOUND: میهمان یافت نشد')
  if (person.status !== PersonStatus.ADMITTED) throw new Error('فقط میهمانان پذیرش‌شده قابل خروج هستند')

  return db.$transaction(async (tx) => {
    const updated = await tx.person.update({
      where: { id: personId },
      data: { status: PersonStatus.EXITED, exitedAt: new Date() },
    })
    await releaseCardsForPersons(tx, [personId])
    await returnDepositsForPersons(tx, tenantId, eventId, [personId], returnedById)
    return updated
  })
}

export async function exitGroup(tenantId: string, eventId: string, groupId: string, returnedById: string) {
  await getGroupOrThrow(tenantId, eventId, groupId)
  await db.$transaction(async (tx) => {
    const members = await tx.person.findMany({
      where: { tenantId, eventId, groupId, status: PersonStatus.ADMITTED },
      select: { id: true },
    })
    await tx.person.updateMany({
      where: { tenantId, eventId, groupId, status: PersonStatus.ADMITTED },
      data: { status: PersonStatus.EXITED, exitedAt: new Date() },
    })
    await releaseCardsForPersons(tx, members.map((m) => m.id))
    await returnDepositsForPersons(tx, tenantId, eventId, members.map((m) => m.id), returnedById)
  })
  return getGroupDetail(tenantId, eventId, groupId)
}

/**
 * خروج زیرمجموعه‌ی انتخابی از اعضای گروه (شامل احتمالاً خود سرپرست) — دقیقاً مثل exitGroup ولی
 * فقط روی personIds داده‌شده. محدودیتی روی خروج مستقل سرپرست اعمال نمی‌شود (طبق طرح، تصمیم:
 * سرپرست می‌تواند به‌تنهایی هم خارج شود؛ UI هشدار نمایشی می‌دهد نه این سرویس).
 */
export async function exitGroupMembers(
  tenantId: string,
  eventId: string,
  groupId: string,
  personIds: string[],
  returnedById: string
) {
  await getGroupOrThrow(tenantId, eventId, groupId)
  await db.$transaction(async (tx) => {
    const members = await tx.person.findMany({
      where: { tenantId, eventId, groupId, id: { in: personIds }, status: PersonStatus.ADMITTED },
      select: { id: true },
    })
    await tx.person.updateMany({
      where: { tenantId, eventId, groupId, id: { in: personIds }, status: PersonStatus.ADMITTED },
      data: { status: PersonStatus.EXITED, exitedAt: new Date() },
    })
    await releaseCardsForPersons(tx, members.map((m) => m.id))
    await returnDepositsForPersons(tx, tenantId, eventId, members.map((m) => m.id), returnedById)
  })
  return getGroupDetail(tenantId, eventId, groupId)
}

/**
 * لغو ثبت اشتباه (نه خروج واقعی): حذف فیزیکی انجام نمی‌شود چون ممکن است کارت/تردد/امانت
 * قبلاً به این فرد مرتبط شده باشد و حذف رکورد آن سوابق را می‌شکند. به‌جایش کارت (اگر ASSIGNED
 * بود) آزاد می‌شود و کد ملی پاک می‌شود تا بشود دوباره با همان کد ملی به‌درستی ثبت‌نام کرد
 * (@@unique([eventId, nationalCode]) وگرنه اجازه‌ی ثبت مجدد را نمی‌دهد).
 */
export async function cancelPerson(tenantId: string, eventId: string, personId: string) {
  const person = await db.person.findFirst({ where: { id: personId, tenantId, eventId } })
  if (!person) throw new Error('NOT_FOUND: میهمان یافت نشد')
  if (person.status === PersonStatus.CANCELLED) throw new Error('این میهمان قبلاً لغو شده است')

  if (person.isSupervisor) {
    const otherActiveMembers = await db.person.count({
      where: {
        tenantId,
        eventId,
        groupId: person.groupId,
        id: { not: personId },
        status: { notIn: [PersonStatus.CANCELLED, PersonStatus.EXITED, PersonStatus.NO_SHOW] },
      },
    })
    if (otherActiveMembers > 0) {
      throw new Error('ابتدا اعضای دیگر گروه را لغو یا خارج کنید، سپس سرپرست را لغو کنید')
    }
  }

  return db.$transaction(async (tx) => {
    const updated = await tx.person.update({
      where: { id: personId },
      data: { status: PersonStatus.CANCELLED, cancelledAt: new Date(), nationalCode: null },
    })
    await releaseCardsForPersons(tx, [personId])
    return updated
  })
}

/**
 * حذف فیزیکی واقعی (Level 1) — برخلاف cancelPerson، فقط وقتی مجاز است که این فرد هیچ اثری
 * در سیستم نداشته باشد (کارت/تردد/امانت). اگر سرپرست تنهای گروه باشد، خود Group هم در همان
 * تراکنش حذف می‌شود چون Group بدون سرپرست/عضو بی‌معناست و Group.supervisorId/Person.groupId
 * به هم وابسته‌اند. اگر شرایط ایمنی برقرار نبود، خطای روشن می‌دهد و کاربر باید از مسیر
 * cancelPerson (لغو نرم) استفاده کند — این تابع هرگز به‌صورت خودکار fallback نمی‌زند.
 */
export async function deletePerson(tenantId: string, eventId: string, personId: string) {
  const person = await db.person.findFirst({ where: { id: personId, tenantId, eventId } })
  if (!person) throw new Error('NOT_FOUND: میهمان یافت نشد')

  const [card, entryLog, deposit] = await Promise.all([
    db.card.findFirst({ where: { personId } }),
    db.entryLog.findFirst({ where: { personId } }),
    db.deposit.findFirst({ where: { personId } }),
  ])
  if (card || entryLog || deposit) {
    throw new Error('این میهمان تردد/کارت/امانت دارد؛ فقط لغو ثبت ممکن است')
  }

  let otherMembersCount = 0
  if (person.isSupervisor) {
    otherMembersCount = await db.person.count({
      where: { tenantId, eventId, groupId: person.groupId, id: { not: personId } },
    })
  }

  return db.$transaction(async (tx) => {
    await tx.person.delete({ where: { id: personId } })
    if (person.isSupervisor && otherMembersCount === 0) {
      await tx.group.delete({ where: { id: person.groupId! } })
    }
  })
}

export async function updatePerson(
  tenantId: string,
  eventId: string,
  personId: string,
  data: UpdatePersonValues
) {
  const person = await db.person.findFirst({ where: { id: personId, tenantId, eventId } })
  if (!person) throw new Error('NOT_FOUND: میهمان یافت نشد')

  return db.person.update({
    where: { id: personId },
    data: {
      firstName: data.firstName,
      lastName: data.lastName,
      nationalCode: data.nationalCode || null,
      gender: data.gender,
      ageGroup: data.ageGroup,
      relationToSupervisor: data.relationToSupervisor || null,
      mobile: data.mobile || null,
      province: data.province || null,
      city: data.city || null,
      address: data.address || null,
      idDocType: data.idDocType,
    },
  })
}
