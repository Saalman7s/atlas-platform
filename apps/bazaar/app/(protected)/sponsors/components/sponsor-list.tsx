'use client'

import { useState } from 'react'
import { toJalali } from '@atlas/persian-date'
import { Badge, Button, Card, EmptyState, KeenIcon, Skeleton, Switch } from '@atlas/ui'
import { formatToman } from '../../products/lib/format'
import { useSponsorList, useToggleAgreement, useToggleSponsorCompany } from '../hooks/use-sponsors'
import { AgreementFormSheet } from './agreement-form-sheet'
import type { SponsorCompanyRow } from '../types'

function AgreementRow({ companyId, agreement }: { companyId: string; agreement: SponsorCompanyRow['agreements'][number] }) {
  const toggleAgreement = useToggleAgreement(companyId)
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border px-3 py-2 text-sm">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-muted-foreground">{agreement.exhibition?.title ?? 'پیش‌فرض (همهٔ نمایشگاه‌ها)'}</span>
        <Badge variant="info" appearance="light" size="sm">شرکت {agreement.companyPercent}٪</Badge>
        <Badge variant="success" appearance="light" size="sm">تخفیف {agreement.discountPercent}٪</Badge>
        <Badge variant="warning" appearance="light" size="sm">سقف {formatToman(agreement.ceilingPerPerson)}</Badge>
      </div>
      <div className="flex items-center gap-2">
        <span className="text-xs text-muted-foreground">{toJalali(agreement.createdAt)}</span>
        <Switch
          checked={agreement.isActive}
          onCheckedChange={(checked) => toggleAgreement.mutate({ agreementId: agreement.id, isActive: checked })}
        />
      </div>
    </div>
  )
}

export function SponsorList() {
  const { data, isLoading } = useSponsorList()
  const items = data?.data.items ?? []
  const toggleCompany = useToggleSponsorCompany()
  const [agreementTarget, setAgreementTarget] = useState<SponsorCompanyRow | null>(null)

  if (isLoading) {
    return (
      <div className="space-y-3">
        {[1, 2].map((i) => (
          <Skeleton key={i} className="h-24 w-full rounded-md" />
        ))}
      </div>
    )
  }

  if (items.length === 0) {
    return <EmptyState title="هیچ شرکت پشتیبانی ثبت نشده" description="اولین شرکت را ثبت کنید" illustration="1" />
  }

  return (
    <>
      <AgreementFormSheet open={!!agreementTarget} onOpenChange={(o) => !o && setAgreementTarget(null)} company={agreementTarget} />

      <div className="space-y-3">
        {items.map((company) => (
          <Card key={company.id} className="p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="font-medium text-foreground">{company.name}</span>
                {!company.isActive && (
                  <Badge variant="destructive" appearance="light" size="sm">غیرفعال</Badge>
                )}
              </div>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" onClick={() => setAgreementTarget(company)}>
                  <KeenIcon icon="plus" className="me-1.5 size-3.5" />
                  قرارداد جدید
                </Button>
                <Switch
                  checked={company.isActive}
                  onCheckedChange={(checked) => toggleCompany.mutate({ id: company.id, isActive: checked })}
                />
              </div>
            </div>

            {company.agreements.length === 0 ? (
              <p className="text-xs text-muted-foreground">هنوز قراردادی برای این شرکت ثبت نشده.</p>
            ) : (
              <div className="space-y-1.5">
                {company.agreements.map((agreement) => (
                  <AgreementRow key={agreement.id} companyId={company.id} agreement={agreement} />
                ))}
              </div>
            )}
          </Card>
        ))}
      </div>
    </>
  )
}
