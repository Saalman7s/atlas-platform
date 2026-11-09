// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/user-management/users/[id]/
// {page.tsx,layout.tsx} — Toolbar + breadcrumb + hero + `Tabs` navigation.
//
// Difference from the reference, deliberate: upstream splits this into a client `layout.tsx` that
// fetches the record with `useQuery` and one route per tab (`[id]/logs/page.tsx`), with a React
// context sharing the record. Here the record is read **once on the server** — the city boundary
// of §ت۹ has to be part of the query (`waybillScope`), and a client fetch would need an API route
// this card does not own (card ۷ owns `app/api/waybills/**`). So the four tabs are
// `Tabs`/`TabsContent` in one client shell whose panels arrive already server-rendered: same
// Metronic markup, no per-tab round trip, no shared-state context needed.
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { toJalaliDateTime } from '@atlas/persian-date'
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
  Button,
  Container,
  KeenIcon,
  Toolbar,
  ToolbarActions,
  ToolbarHeading,
  ToolbarTitle,
} from '@atlas/ui'
import { db } from '@/lib/db'
import { requireWaybillViewer, waybillScope } from '../_lib/waybill-access'
import { WaybillHero } from './_components/waybill-hero'
import { WaybillTabs } from './_components/waybill-tabs'
import { CargoPanel } from './_components/cargo-panel'
import { DeliveryPanel } from './_components/delivery-panel'
import { DiscrepanciesPanel } from './_components/discrepancies-panel'
import { SmsPanel } from './_components/sms-panel'

interface PageProps {
  params: Promise<{ id: string }>
}

export default async function WaybillDetailPage({ params }: PageProps) {
  const viewer = await requireWaybillViewer()
  const { id } = await params

  const waybill = await db.waybill.findFirst({
    // `findFirst` with a scoped `where`, not `findUnique({ id })`: a waybill of another carrier or
    // another city must be a ۴۰۴ decided by the query itself (ت۱، §ت۹).
    where: waybillScope(viewer, id),
    include: {
      originBranch: { select: { name: true, numberPrefix: true, city: { select: { name: true } } } },
      destBranch: { select: { name: true, city: { select: { name: true } } } },
      issuedByUser: { select: { name: true, phone: true, role: true } },
      delivery: {
        include: {
          deliveredByUser: {
            select: { name: true, branch: { select: { name: true, city: { select: { name: true } } } } },
          },
        },
      },
      discrepancies: {
        orderBy: { createdAt: 'desc' },
        include: { reportedBy: { select: { name: true } } },
      },
      smsMessages: { orderBy: { createdAt: 'desc' } },
    },
  })

  if (!waybill) notFound()

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>بارنامه {waybill.number}</ToolbarTitle>
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem>
                  <BreadcrumbLink href="/dashboard/overview">پیشخوان</BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <BreadcrumbLink href="/dashboard/waybills">بارنامه‌ها</BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <BreadcrumbPage>{waybill.number}</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </ToolbarHeading>
          <ToolbarActions>
            <Button asChild variant="outline">
              <Link href="/dashboard/waybills">
                <KeenIcon icon="arrow-right" className="me-2" />
                بازگشت به فهرست
              </Link>
            </Button>
            {/* TODO: مرجع مترونیک این‌جا دکمه‌ی «ویرایش کاربر» دارد. عامدانه ساخته نشده —
                هیچ نقشی از این صفحه بارنامه را ویرایش نمی‌کند و بارنامه‌ی بسته حتی کنترل
                غیرفعال هم ندارد (پیوست۱ بند۲). */}
          </ToolbarActions>
        </Toolbar>

        <WaybillHero
          number={waybill.number}
          status={waybill.status}
          freightMode={waybill.freightMode}
          amount={waybill.amount}
          pieces={waybill.pieces}
          originCity={waybill.originBranch.city.name}
          originBranch={waybill.originBranch.name}
          destCity={waybill.destBranch.city.name}
          destBranch={waybill.destBranch.name}
          issuedAt={toJalaliDateTime(waybill.issuedAt)}
          closedAt={waybill.closedAt ? toJalaliDateTime(waybill.closedAt) : null}
        />

        <WaybillTabs
          deliveryCount={waybill.delivery ? 1 : 0}
          discrepancyCount={waybill.discrepancies.length}
          smsCount={waybill.smsMessages.length}
          cargo={
            <CargoPanel
              senderName={waybill.senderName}
              senderPhone={waybill.senderPhone}
              receiverName={waybill.receiverName}
              receiverPhone={waybill.receiverPhone}
              cargoDescription={waybill.cargoDescription}
              pieces={waybill.pieces}
              amount={waybill.amount}
              freightMode={waybill.freightMode}
              number={waybill.number}
              numberPrefix={waybill.originBranch.numberPrefix}
              monthKey={waybill.monthKey}
              issuedAt={toJalaliDateTime(waybill.issuedAt)}
              issuedByName={waybill.issuedByUser.name}
              issuedByPhone={waybill.issuedByUser.phone}
              issuedByRole={waybill.issuedByUser.role}
            />
          }
          delivery={
            <DeliveryPanel
              waybillId={waybill.id}
              status={waybill.status}
              delivery={
                waybill.delivery
                  ? {
                      receiverName: waybill.delivery.receiverName,
                      receiverNationalCode: waybill.delivery.receiverNationalCode,
                      receiverPhone: waybill.delivery.receiverPhone,
                      collectedAmount: waybill.delivery.collectedAmount,
                      deliveredAt: toJalaliDateTime(waybill.delivery.deliveredAt),
                      hasSignature: Boolean(waybill.delivery.signatureKey),
                      hasCargoPhoto: Boolean(waybill.delivery.cargoPhotoKey),
                      deliveredByName: waybill.delivery.deliveredByUser.name,
                      deliveredByPlace:
                        waybill.delivery.deliveredByUser.branch?.city.name ??
                        waybill.destBranch.city.name,
                    }
                  : null
              }
            />
          }
          discrepancies={
            <DiscrepanciesPanel
              waybillId={waybill.id}
              items={waybill.discrepancies.map((item) => ({
                id: item.id,
                kind: item.kind,
                description: item.description,
                count: item.count,
                photoCount: item.photoKeys.length,
                createdAt: toJalaliDateTime(item.createdAt),
                reportedByName: item.reportedBy.name,
              }))}
            />
          }
          sms={
            <SmsPanel
              items={waybill.smsMessages.map((item) => ({
                id: item.id,
                to: item.to,
                template: item.template,
                body: item.body,
                status: item.status,
                createdAt: toJalaliDateTime(item.createdAt),
                sentAt: item.sentAt ? toJalaliDateTime(item.sentAt) : null,
              }))}
            />
          }
        />
      </Container>
    </>
  )
}
