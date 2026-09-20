import type { CertificationItem, PublicationItem } from './types'

interface CredentialsListProps {
  certifications: CertificationItem[]
  publications: PublicationItem[]
  className?: string
  itemClassName?: string
}

export function CredentialsList({ certifications, publications, className, itemClassName }: CredentialsListProps) {
  return (
    <div className={className ?? 'space-y-2'}>
      {certifications.map((c) => (
        <p key={c.id} className={itemClassName ?? 'text-sm text-muted-foreground'}>{c.title}{c.issuer ? ` — ${c.issuer}` : ''}</p>
      ))}
      {publications.map((p) => (
        <p key={p.id} className={itemClassName ?? 'text-sm text-muted-foreground'}>{p.title}</p>
      ))}
    </div>
  )
}
