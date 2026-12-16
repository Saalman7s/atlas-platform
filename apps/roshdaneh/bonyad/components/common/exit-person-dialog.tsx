import type { ComponentProps } from 'react'
import { ExitPersonDialog as Base } from '@/components/common/exit-person-dialog'

export type ExitPersonDialogProps = ComponentProps<typeof Base>

export function ExitPersonDialog(props: Omit<ExitPersonDialogProps, 'apiBase'>) {
  return <Base {...props} apiBase="hosting" />
}
