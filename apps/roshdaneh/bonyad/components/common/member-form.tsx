import type { ComponentProps } from 'react'
import { MemberForm as Base } from '@/components/common/member-form'

export type MemberFormProps = ComponentProps<typeof Base>

export function MemberForm(props: Omit<MemberFormProps, 'apiBase'>) {
  return <Base {...props} apiBase="hosting" />
}
