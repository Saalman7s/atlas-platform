import type { ComponentProps } from 'react'
import { CancelPersonDialog as Base } from '@/components/common/cancel-person-dialog'

export type CancelPersonDialogProps = ComponentProps<typeof Base>

export function CancelPersonDialog(props: Omit<CancelPersonDialogProps, 'apiBase'>) {
  return <Base {...props} apiBase="hosting" />
}
