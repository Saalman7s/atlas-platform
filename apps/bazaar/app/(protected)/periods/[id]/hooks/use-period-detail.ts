// فاز ۱۷ گام ۵ — هوک‌های صفحهٔ جزئیات یک دورهٔ مالی (کارت ۱۰): دوره، پیش‌بررسی، بستن،
// گزارش سود دوره، و بازگشایی (کارت ۱۵).
//
// کارت ۰۹ فقط usePeriodList/useCreatePeriod دارد (`.../periods/hooks/use-periods.ts`)؛
// طبق متن کارت ۱۰، هوک‌های این صفحه در پوشهٔ خودش می‌مانند، نه در پوشهٔ آن کارت.
// الگو عیناً همان use-periods.ts: useQuery/useMutation، apiFetch/jsonBody، toast از sonner.
'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { apiFetch, jsonBody } from '@/lib/api-fetch'
import type { PeriodPLReportResponse, PeriodRow } from '../../types'
import type { PreflightFinding, PreflightFindingCode } from '@/lib/periods/collect-period-inputs'
import type { ReopenFinding } from '@/lib/periods/reopen-preconditions'
import type { ValuationBasis } from '@/lib/inventory/valuation-as-of'

const ROOT_KEY = 'bazaar-periods'
const DETAIL_KEY = 'bazaar-period-detail'

function useInvalidatePeriodDetail(id: string) {
  const qc = useQueryClient()
  return () => {
    // بدون exact — همهٔ کلیدهای زیرمجموعه (preflight، reopen) هم باطل می‌شوند
    qc.invalidateQueries({ queryKey: [DETAIL_KEY, id] })
    qc.invalidateQueries({ queryKey: [DETAIL_KEY, 'report'] })
    qc.invalidateQueries({ queryKey: [ROOT_KEY] }) // فهرست دوره‌ها هم وضعیتش عوض شده
  }
}

// ── خودِ دوره ────────────────────────────────────────────────────────────────────

export interface PeriodDetailResponse {
  success: true
  data: PeriodRow
}

export function usePeriod(id: string) {
  return useQuery({
    queryKey: [DETAIL_KEY, id],
    queryFn: () => apiFetch<PeriodDetailResponse>(`/api/periods/${id}`),
  })
}

// ── پیش‌بررسی (کارت ۰۶ — GET …/preflight) ───────────────────────────────────────

export interface PreflightResponse {
  success: true
  data: { ready: boolean; findings: PreflightFinding[] }
}

export function usePeriodPreflight(id: string, enabled: boolean) {
  return useQuery({
    queryKey: [DETAIL_KEY, id, 'preflight'],
    queryFn: () => apiFetch<PreflightResponse>(`/api/periods/${id}/preflight`),
    enabled,
    // وضعیت پیش‌شرط می‌تواند با یک سند که در تب دیگر تأیید شد عوض شود — بدون این،
    // دکمهٔ غیرفعال‌شده روی داده‌ای قدیمی می‌ماند و کاربر گمان می‌کند قفل شده.
    refetchOnWindowFocus: true,
  })
}

// ── اسنپ‌شات ارزش‌گذاری موجودی (کارت ۰۵ — GET/POST /api/inventory/valuation) ────────
// کارت ۱۷: دکمهٔ «محاسبهٔ ارزش موجودی» روی یافته‌های OPENING_SEED_MISSING و
// PERIOD_END_SNAPSHOT_MISSING این مسیر مشترک را صدا می‌زند؛ تاریخ و basis را خودِ
// close-period-panel از period.startDate/endDate می‌سازد، نه این‌جا.

export interface ValuationPreviewLine {
  productId: string
  qty: number
  unitCost: number | null
  value: number
}

export interface ValuationPreviewResponse {
  success: true
  data: {
    asOf: string
    totalValue: number
    uncostedProductCount: number
    negativeQtyProductCount: number
    lines: ValuationPreviewLine[]
  }
}

export function useValuationPreview(dateOnly: string | undefined, basis: ValuationBasis, enabled: boolean) {
  return useQuery({
    queryKey: [DETAIL_KEY, 'valuation-preview', dateOnly, basis],
    queryFn: () =>
      apiFetch<ValuationPreviewResponse>(`/api/inventory/valuation?asOf=${dateOnly}&basis=${basis}`),
    enabled: enabled && Boolean(dateOnly),
  })
}

export interface CreateValuationSnapshotPayload {
  asOf: string
  basis: ValuationBasis
}

export function useCreateValuationSnapshot(id: string) {
  const invalidate = useInvalidatePeriodDetail(id)
  return useMutation({
    mutationFn: (payload: CreateValuationSnapshotPayload) =>
      apiFetch<{ success: true; data: unknown }>('/api/inventory/valuation', jsonBody('POST', payload)),
    onSuccess: () => {
      // پیش‌بررسی (preflight) و گزارش سود دوره هر دو به این اسنپ‌شات وابسته‌اند —
      // invalidate زیرمجموعهٔ [DETAIL_KEY, id] هر دو را پاک می‌کند (بدون exact).
      invalidate()
      toast.success('اسنپ‌شات ارزش موجودی ثبت شد')
    },
    onError: (err: Error) => toast.error(err.message),
  })
}

// ── بستن (کارت ۰۶ — POST …/close) ───────────────────────────────────────────────

export interface ClosePeriodPayload {
  settlement?: 'RETAINED' | 'PAID'
  paymentMethod?: 'CASH' | 'CARD_TRANSFER' | 'CARD_READER'
  /** فاز ۲۱ کارت ۲۴ (س۳): کدهای یافته‌های warning (مثل DEPRECIATION_MONTHS_MISSING)
   *  که کاربر در پنل تیک زده. */
  acknowledgedWarnings?: PreflightFindingCode[]
  /** فاز ۲۱ کارت ۳۳ (ق۱۲ بند ۲الف): مدیر می‌تواند هم‌زمان با بستن دوره استهلاک را
   *  تأیید کند — اختیاری، فقط برای COVERED. */
  approveDepreciation?: boolean
}

export function useClosePeriod(id: string) {
  const invalidate = useInvalidatePeriodDetail(id)
  return useMutation({
    mutationFn: (payload: ClosePeriodPayload) =>
      apiFetch<{ success: true; data: unknown }>(`/api/periods/${id}/close`, jsonBody('POST', payload)),
    onSuccess: () => {
      invalidate()
      toast.success('دوره بسته شد')
    },
    onError: (err: Error) => toast.error(err.message),
  })
}

// ── گزارش سود دوره (کارت ۰۸ — GET /api/reports/period؟jalaliYear&quarter) ──────
// همان مسیری که کارت ۱۲ هم می‌خواند؛ این‌جا هوک جدا دارد چون کارت ۱۲ پوشهٔ دیگری
// مالک است (apps/bazaar/app/(protected)/reports/period/**) — نه پوشهٔ این کارت.

export function usePeriodPLReport(jalaliYear: number | undefined, quarter: number | undefined, enabled: boolean) {
  return useQuery({
    queryKey: [DETAIL_KEY, 'report', jalaliYear, quarter],
    queryFn: () =>
      apiFetch<PeriodPLReportResponse>(`/api/reports/period?jalaliYear=${jalaliYear}&quarter=${quarter}`),
    enabled: enabled && jalaliYear != null && quarter != null,
    placeholderData: (prev) => prev,
  })
}

// ── نوع ذی‌نفع (شریک/سرمایه‌گذار) برای جدول توزیع ───────────────────────────────
// GET /api/reports/period جدول توزیع را بدون `kind` برمی‌گرداند (کارت ۰۸/۰۹ شکل
// مشترک `PeriodDistributionRow` این فیلد را ندارد). به‌جای افزودن فیلد تازه به آن
// شکل مشترک یا دست‌زدن به مسیر API کارت ۰۸ (هر دو بیرون از مالکیت کارت ۱۰ است)، این‌جا
// با GET /api/stakeholders (کارت ۱۴ گام ۴، از قبل موجود) جوین سمت کلاینت می‌شود.

export type StakeholderKindMap = Record<string, 'PARTNER' | 'INVESTOR'>

interface StakeholderListResponse {
  success: true
  data: { items: { id: string; kind: 'PARTNER' | 'INVESTOR' }[] }
}

export function useStakeholderKinds() {
  return useQuery({
    queryKey: [DETAIL_KEY, 'stakeholder-kinds'],
    queryFn: () => apiFetch<StakeholderListResponse>('/api/stakeholders?all=1'),
    select: (res): StakeholderKindMap => {
      const map: StakeholderKindMap = {}
      for (const s of res.data.items) map[s.id] = s.kind
      return map
    },
    staleTime: 5 * 60 * 1000,
  })
}

// ── بازگشایی (کارت ۱۵ — GET/POST …/reopen) ──────────────────────────────────────

export interface ReopenHistoryEntryDto {
  id: string
  createdAt: string
  createdByName: string
  reason: string
  payloadSha256: string
}

export interface ReopenGateResponse {
  success: true
  data: { blockers: ReopenFinding[]; warnings: ReopenFinding[]; history: ReopenHistoryEntryDto[] }
}

export function useReopenGate(id: string, enabled: boolean) {
  return useQuery({
    queryKey: [DETAIL_KEY, id, 'reopen'],
    queryFn: () => apiFetch<ReopenGateResponse>(`/api/periods/${id}/reopen`),
    enabled,
  })
}

/**
 * کلید تاییدیهٔ یک هشدار — دقیقاً همان قراردادی که `lib/periods/reopen-period.ts`'s
 * `warningKey` توضیح می‌دهد (`code` تنها وقتی `subjectId` ندارد، وگرنه
 * `code:subjectId`). عمداً این‌جا دوباره نوشته شده، نه import شده: آن فایل سروری
 * `node:crypto` را در بالای خودش import می‌کند (برای `sha256Hex`) و این یک هوک
 * کلاینتی است — وارد کردن آن یعنی تلاش برای bundle کردن یک ماژول Node-only برای
 * مرورگر. یک خط، با همان قاعدهٔ منبع، تکرار منطق نیست.
 */
export function reopenWarningKey(finding: Pick<ReopenFinding, 'code' | 'subjectId'>): string {
  return finding.subjectId ? `${finding.code}:${finding.subjectId}` : finding.code
}

/**
 * خطای POST …/reopen با فیلدهای اضافهٔ پاسخ ۴۰۹ (`blockers` یا `warnings` تازه).
 * `apiFetch` معمولی (`@/lib/api-fetch`, بیرون از مالکیت کارت ۱۰) فقط `error` را نگه
 * می‌دارد و بقیهٔ بدنه را دور می‌ریزد — ولی کارت ۱۰ باید دقیقاً `warnings` تازه را
 * دوباره نشان بدهد و تیک را پاک کند، نه فقط یک پیام متنی. پس این مسیر fetch مجزا
 * دارد، به‌جای دست‌کاری فایل مشترکی که بیرون از `paths` این کارت است.
 */
export class ReopenApiError extends Error {
  blockers?: ReopenFinding[]
  warnings?: ReopenFinding[]
  constructor(message: string, extra?: { blockers?: ReopenFinding[]; warnings?: ReopenFinding[] }) {
    super(message)
    this.blockers = extra?.blockers
    this.warnings = extra?.warnings
  }
}

export interface ReopenPeriodPayload {
  reason: string
  acknowledgedWarnings: string[]
}

// ── تأیید استهلاک (کارت ۳۳ — POST …/depreciation-approval) ─────────────────────────
// ق۱۲ بند ۲ب: روی دورهٔ بستهٔ COVERED بدون تأیید — فقط ADMIN/SUPER_ADMIN.

export function useApproveDepreciation(id: string) {
  const invalidate = useInvalidatePeriodDetail(id)
  return useMutation({
    mutationFn: () =>
      apiFetch<{ success: true; data: unknown }>(`/api/periods/${id}/depreciation-approval`, jsonBody('POST', {})),
    onSuccess: () => {
      invalidate()
      toast.success('استهلاک دوره تأیید شد')
    },
    onError: (err: Error) => toast.error(err.message),
  })
}

export function useReopenPeriod(id: string) {
  const invalidate = useInvalidatePeriodDetail(id)
  return useMutation({
    mutationFn: async (payload: ReopenPeriodPayload) => {
      const res = await fetch(`/api/periods/${id}/reopen`, jsonBody('POST', payload))
      const text = await res.text()
      let json: unknown
      try {
        json = text ? JSON.parse(text) : {}
      } catch {
        throw new Error(`پاسخ نامعتبر از سرور (${res.status})`)
      }
      if (!res.ok) {
        const body = json as { error?: string; blockers?: ReopenFinding[]; warnings?: ReopenFinding[] }
        throw new ReopenApiError(body.error ?? `خطای سرور (${res.status})`, {
          blockers: body.blockers,
          warnings: body.warnings,
        })
      }
      return json as { success: true; data: { period: unknown; backupId: string } }
    },
    onSuccess: () => {
      invalidate()
      toast.success('دوره بازگشایی شد')
    },
  })
}
