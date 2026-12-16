import type { ComponentProps } from 'react'
import { DeletePersonDialog as Base } from '@/components/common/delete-person-dialog'

export type DeletePersonDialogProps = ComponentProps<typeof Base>

export function DeletePersonDialog(props: Omit<DeletePersonDialogProps, 'apiBase'>) {
  return <Base {...props} apiBase="hosting" />
}
