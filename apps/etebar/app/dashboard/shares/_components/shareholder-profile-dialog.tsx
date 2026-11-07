'use client'

// dashboard-polish D: پروفایل سهامدار — همهٔ فیلدهای «تکمیل اطلاعات» + مدارک + لینک پروندهٔ پرسنلی.
// داده از خود ردیف لیست می‌آید (GET /api/shares → item.profile)، درخواست اضافه ندارد.
import Link from 'next/link'
import { toJalali } from '@atlas/persian-date'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogBody, DialogFooter } from '@atlas/ui'
import { Button } from '@atlas/ui'
import { Alert, AlertDescription } from '@atlas/ui'
import { useTranslation } from '@/hooks/useTranslation'
import { IdentityBadge } from '@/app/dashboard/personnel/_components/identity-badge'
import { ProfileStatusBadges } from './profile-status-badges'
import type { ShareRow } from './shares-table'

function Field({ label, value, ltr }: { label: string; value: string | null | undefined; ltr?: boolean }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="text-sm break-words" dir={ltr ? 'ltr' : undefined}>
        {value ? value : '—'}
      </dd>
    </div>
  )
}

function Doc({ label, url, empty }: { label: string; url: string | null; empty: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-xs text-muted-foreground">{label}</span>
      {url ? (
        <a href={url} target="_blank" rel="noreferrer" className="block rounded-md border border-input overflow-hidden bg-accent/30">
          {/\.pdf($|\?)/i.test(url) ? (
            <span className="block p-4 text-sm text-primary">{label}</span>
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={url} alt={label} className="w-full max-h-48 object-contain" />
          )}
        </a>
      ) : (
        <span className="text-sm text-muted-foreground">{empty}</span>
      )}
    </div>
  )
}

export function ShareholderProfileDialog({ row, onClose }: { row: ShareRow; onClose: () => void }) {
  const { t } = useTranslation()
  const p = row.profile
  const name = `${row.personnel?.firstName ?? ''} ${row.personnel?.lastName ?? ''}`.trim()
  const c = (k: string) => t(`shares.holders.columns.${k}`)

  return (
    <Dialog open onOpenChange={(v) => { if (!v) onClose() }}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{t('shares.holders.profile.title')}: {name}</DialogTitle>
        </DialogHeader>
        <DialogBody className="space-y-5" data-testid="shareholder-profile">
          <div className="flex flex-wrap items-center gap-2">
            <IdentityBadge status={row.identityStatus} />
            {p && <ProfileStatusBadges complete={p.profileComplete} confirmed={p.profileConfirmed} />}
          </div>

          {p && !p.profileComplete && (
            <Alert variant="warning">
              <AlertDescription>
                {t('shares.holders.profile.missing')}: {p.missingFields.join('، ')}
              </AlertDescription>
            </Alert>
          )}

          {p ? (
            <>
              <section className="space-y-3">
                <h3 className="text-sm font-semibold">{t('shares.holders.profile.personal')}</h3>
                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Field label={c('nationalCode')} value={p.nationalCode} ltr />
                  <Field label={c('fatherName')} value={p.fatherName} />
                  <Field label={c('birthDate')} value={p.birthDate ? toJalali(p.birthDate) : null} />
                  <Field label={c('idBookletNumber')} value={p.idBookletNumber} ltr />
                  <Field label={c('idIssuePlace')} value={p.idIssuePlace} />
                  <Field label={c('workPlace')} value={row.workPlace ?? p.workPlace} />
                </dl>
              </section>

              <section className="space-y-3">
                <h3 className="text-sm font-semibold">{t('shares.holders.profile.contact')}</h3>
                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Field label={c('mobile')} value={p.mobile} ltr />
                  <Field label={c('emergencyPhone')} value={p.emergencyPhone} ltr />
                  <Field label={c('province')} value={p.province} />
                  <Field label={c('city')} value={p.city} />
                  <Field label={c('postalCode')} value={p.postalCode} ltr />
                  <div className="sm:col-span-2">
                    <Field label={c('address')} value={p.address} />
                  </div>
                </dl>
              </section>

              <section className="space-y-3">
                <h3 className="text-sm font-semibold">{t('shares.holders.profile.documents')}</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Doc label={t('shares.holders.profile.idBookletImage')} url={p.idBookletImageUrl} empty={t('shares.holders.profile.noDocument')} />
                  <Doc label={t('shares.holders.profile.nationalCardImage')} url={p.nationalCardImageUrl} empty={t('shares.holders.profile.noDocument')} />
                </div>
              </section>
            </>
          ) : null}
        </DialogBody>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>{t('shares.holders.profile.close')}</Button>
          <Button variant="primary" asChild>
            <Link href={`/dashboard/personnel/${row.personnelId}`}>{t('shares.holders.profile.openPersonnel')}</Link>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
