export const ITEKAF_ELIGIBLE_CLUBS = ['harakat', 'javanaha', 'basij_sisters'] as const

export function hasItekafClubAccess(clubs: readonly string[] | null | undefined) {
  return Boolean(clubs?.some((club) => (ITEKAF_ELIGIBLE_CLUBS as readonly string[]).includes(club)))
}
