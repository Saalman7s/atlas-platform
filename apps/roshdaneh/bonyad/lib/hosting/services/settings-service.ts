import { db } from '@/bonyad/lib/hosting/db'
import type { UpdateSettingsValues } from '@/bonyad/lib/hosting/validations/settings'
import type { UpdateSmsSettingsValues, UpdateSurveySettingsValues } from '@/bonyad/lib/hosting/validations/sms'

export async function getSettings(tenantId: string) {
  const settings = await db.tenantSettings.findUnique({
    where: { tenantId },
    include: { tenant: { select: { venueType: true, slug: true } } },
  })
  if (!settings) throw new Error('NOT_FOUND: تنظیمات مستأجر یافت نشد')
  return settings
}

export async function updateSettings(tenantId: string, data: UpdateSettingsValues) {
  await getSettings(tenantId)

  return db.$transaction(async (tx) => {
    await tx.tenant.update({
      where: { id: tenantId },
      data: { venueType: data.venueType },
    })
    return tx.tenantSettings.update({
      where: { tenantId },
      data: {
        venueName: data.venueName,
        logoUrl: data.logoUrl || null,
        defaultCardStart: data.defaultCardStart,
        defaultCardCount: data.defaultCardCount,
        defaultKhademCardStart: data.defaultKhademCardStart,
        defaultKhademCardCount: data.defaultKhademCardCount,
        maleCapacity: data.maleCapacity ?? null,
        femaleCapacity: data.femaleCapacity ?? null,
        requireMobile: data.requireMobile,
        enableDeposits: data.enableDeposits,
        enableCharity: data.enableCharity,
        enableCameraScan: data.enableCameraScan,
        defaultBreakfastStart: data.defaultBreakfastStart,
        defaultBreakfastEnd: data.defaultBreakfastEnd,
        defaultLunchStart: data.defaultLunchStart,
        defaultLunchEnd: data.defaultLunchEnd,
        defaultDinnerStart: data.defaultDinnerStart,
        defaultDinnerEnd: data.defaultDinnerEnd,
      },
      include: { tenant: { select: { venueType: true, slug: true } } },
    })
  })
}

export async function updateSmsSettings(tenantId: string, data: UpdateSmsSettingsValues) {
  await getSettings(tenantId)
  return db.tenantSettings.update({
    where: { tenantId },
    data: {
      publicBaseUrl: data.publicBaseUrl || null,
      smsProvider: data.smsProvider,
      smsApiKey: data.smsApiKey || null,
      smsLineNumber: data.smsLineNumber || null,
      smsTemplates: data.smsTemplates,
    },
  })
}

export async function updateSurveySettings(tenantId: string, data: UpdateSurveySettingsValues) {
  await getSettings(tenantId)
  return db.tenantSettings.update({
    where: { tenantId },
    data: {
      ...(data.enableSurvey !== undefined && { enableSurvey: data.enableSurvey }),
      ...(data.surveyShareTemplate !== undefined && { surveyShareTemplate: data.surveyShareTemplate }),
    },
  })
}
