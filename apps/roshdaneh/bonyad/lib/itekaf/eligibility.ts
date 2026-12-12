export const ITEKAF_ELIGIBLE_CLUBS = ['harakat', 'javanaha', 'basij_sisters'] as const

export function hasItekafClubAccess(clubs: readonly string[] | null | undefined) {
  return Boolean(clubs?.some((club) => (ITEKAF_ELIGIBLE_CLUBS as readonly string[]).includes(club)))
}

/** ورود به فرم ثبت‌نام اعتکاف فقط پس از تأیید احراز هویت سطح ۲ ممکن است. */
export function isLevel2Approved(application: { status?: string | null } | null | undefined) {
  return application?.status === 'APPROVED'
}
