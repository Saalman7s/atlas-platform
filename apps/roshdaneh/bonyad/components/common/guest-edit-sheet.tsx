import type { ComponentProps } from 'react'
import { GuestEditSheet as BaseGuestEditSheet } from '@/components/common/guest-edit-sheet'

export type { GuestEditData } from '@/components/common/guest-edit-sheet'

export function GuestEditSheet(props: Omit<ComponentProps<typeof BaseGuestEditSheet>, 'apiBase'>) {
  return <BaseGuestEditSheet {...props} apiBase="hosting" />
}
