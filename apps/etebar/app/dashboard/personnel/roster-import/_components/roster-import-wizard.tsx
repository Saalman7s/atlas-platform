// Source: apps/etebar/app/dashboard/personnel/bulk-import/page.tsx (الگوی wizard ورود دسته‌ای ← vendor/metronic/.../account/members/import-members)
'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { toast } from 'sonner'
import { Alert, AlertContent, AlertDescription, AlertIcon, AlertTitle } from '@atlas/ui'
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, CardToolbar, KeenIcon } from '@atlas/ui'
import { Container, Toolbar, ToolbarActions, ToolbarHeading, ToolbarTitle } from '@atlas/ui'
import { Stepper, StepperIndicator, StepperItem, StepperNav, StepperSeparator, StepperTitle, StepperTrigger } from '@atlas/ui'
import { FileUploadZone } from '@/components/shared/excel-import'
import { useTranslation } from '@/hooks/useTranslation'
import {
  detectColumnMapping,
  detectListDate,
  detectListType,
  findHeaderRow,
  orderActiveSheets,
  readWorkbook,
  validateSheetConfigs,
  type RawSheet,
  type RosterReportEntry,
  type RosterSheetConfig,
} from '@/lib/personnel/roster-import'
import type { RosterSheetSummary } from '@/lib/personnel/roster-import/request'
import { DownloadReportButton, ReportTable } from './report-table'
import { SheetConfigCard } from './sheet-config-card'

type Step = 'upload' | 'sheets' | 'preview' | 'done'
const STEPS: Step[] = ['upload', 'sheets', 'preview', 'done']

type CommittedSummary = RosterSheetSummary & { importId: string }

function defaultConfig(sheet: RawSheet, fileName: string): RosterSheetConfig {
  const hasData = sheet.rows.some((r) => r.some((c) => c != null && String(c).trim() !== ''))
  const listType = hasData ? detectListType(sheet.name) : null
  const headerRowIndex = findHeaderRow(sheet.rows)
  return {
    sheetName: sheet.name,
    listType,
    listDate: detectListDate(sheet.name, fileName) ?? '',
    headerRowIndex,
    mapping: detectColumnMapping(sheet.rows, headerRowIndex, listType),
  }
}

function buildForm(file: File, configs: RosterSheetConfig[]) {
  const form = new FormData()
  form.append('file', file)
  form.append('config', JSON.stringify({ sheets: configs }))
  return form
}

export function RosterImportWizard() {
  const { t } = useTranslation()
  const [step, setStep] = useState<Step>('upload')
  const [file, setFile] = useState<File | null>(null)
  const [reading, setReading] = useState(false)
  const [sheets, setSheets] = useState<RawSheet[]>([])
  const [configs, setConfigs] = useState<RosterSheetConfig[]>([])
  const [previewing, setPreviewing] = useState(false)
  const [preview, setPreview] = useState<RosterSheetSummary[] | null>(null)
  const [committing, setCommitting] = useState(false)
  const [committed, setCommitted] = useState<CommittedSummary[] | null>(null)
  const [commitError, setCommitError] = useState<string | null>(null)

  const issues = useMemo(() => validateSheetConfigs(configs, sheets.map((s) => s.name)), [configs, sheets])
  const executionOrder = useMemo(() => orderActiveSheets(configs), [configs])

  function reset() {
    setStep('upload')
    setFile(null)
    setSheets([])
    setConfigs([])
    setPreview(null)
    setCommitted(null)
    setCommitError(null)
  }

  async function handleRead() {
    if (!file) return
    setReading(true)
    try {
      const workbook = await readWorkbook(file)
      setSheets(workbook)
      setConfigs(workbook.map((s) => defaultConfig(s, file.name)))
      setStep('sheets')
    } catch {
      toast.error(t('rosterImport.upload.readError'))
    } finally {
      setReading(false)
    }
  }

  async function handlePreview() {
    if (!file) return
    setPreviewing(true)
    try {
      const res = await fetch('/api/personnel/roster-import/preview', { method: 'POST', body: buildForm(file, configs) })
      const json = await res.json()
      if (!res.ok || !json.success) throw new Error(json.error ?? t('common.messages.error'))
      setPreview(json.data.sheets)
      setStep('preview')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('common.messages.error'))
    } finally {
      setPreviewing(false)
    }
  }

  async function handleCommit() {
    if (!file) return
    setCommitting(true)
    setCommitError(null)
    try {
      const res = await fetch('/api/personnel/roster-import/commit', { method: 'POST', body: buildForm(file, configs) })
      const json = await res.json()
      if (!res.ok || !json.success) {
        setCommitError(json.error ?? t('common.messages.error'))
        if (json.committedSheets?.length) {
          setCommitted(json.committedSheets)
          setStep('done')
        }
        return
      }
      setCommitted(json.data.sheets)
      setStep('done')
      toast.success(t('rosterImport.done.cardTitle'))
    } catch (error) {
      setCommitError(error instanceof Error ? error.message : t('common.messages.error'))
    } finally {
      setCommitting(false)
    }
  }

  const reportFileName = (suffix: string) => `roster-report-${(file?.name ?? 'file').replace(/\.[^.]+$/, '')}-${suffix}.csv`
  const allEntries = (summaries: RosterSheetSummary[]): RosterReportEntry[] => summaries.flatMap((s) => s.entries)

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>{t('rosterImport.title')}</ToolbarTitle>
            <p className="text-sm text-muted-foreground">{t('rosterImport.subtitle')}</p>
          </ToolbarHeading>
          <ToolbarActions>
            <Link href="/dashboard/personnel/roster-import/history">
              <Button variant="outline" size="sm">
                <KeenIcon icon="time" className="me-1.5" />
                {t('rosterImport.historyButton')}
              </Button>
            </Link>
            <Link href="/dashboard/personnel">
              <Button variant="outline" size="sm">
                <KeenIcon icon="arrow-right" className="me-1.5" />
                {t('common.buttons.back')}
              </Button>
            </Link>
          </ToolbarActions>
        </Toolbar>
      </Container>

      <Container>
        <div className="grid gap-5">
          <Card>
            <CardContent className="p-5">
              <Stepper value={STEPS.indexOf(step) + 1} className="w-full">
                <StepperNav className="w-full">
                  {STEPS.map((s, i) => (
                    <StepperItem key={s} step={i + 1} disabled className="relative">
                      <StepperTrigger className="flex items-center gap-2" data-testid={`wizard-step-${s}`}>
                        <StepperIndicator className="size-7 text-xs data-[state=completed]:bg-primary data-[state=completed]:text-primary-foreground data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=inactive]:bg-muted">
                          {i + 1}
                        </StepperIndicator>
                        <StepperTitle className="text-sm">{t(`rosterImport.steps.${s}`)}</StepperTitle>
                      </StepperTrigger>
                      {i < STEPS.length - 1 && <StepperSeparator className="mx-3 group-data-[state=completed]/step:bg-primary" />}
                    </StepperItem>
                  ))}
                </StepperNav>
              </Stepper>
            </CardContent>
          </Card>

          {step === 'upload' && (
            <Card>
              <CardHeader>
                <CardTitle>{t('rosterImport.upload.cardTitle')}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-5">
                <Alert variant="secondary">
                  <AlertIcon><KeenIcon icon="information-2" /></AlertIcon>
                  <AlertDescription>{t('rosterImport.upload.hint')}</AlertDescription>
                </Alert>
                <div data-testid="roster-file-zone">
                  <FileUploadZone onFileSelect={setFile} selectedFile={file} />
                </div>
                <div className="flex justify-end">
                  <Button onClick={handleRead} disabled={!file || reading} data-testid="roster-read-file">
                    <KeenIcon icon={reading ? 'loading' : 'arrow-left'} className={reading ? 'animate-spin' : undefined} />
                    {reading ? t('rosterImport.upload.reading') : t('rosterImport.upload.read')}
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {step === 'sheets' && (
            <>
              {sheets.map((sheet, index) => (
                <SheetConfigCard
                  key={sheet.name}
                  index={index}
                  sheet={sheet}
                  config={configs[index]}
                  issues={issues.filter((i) => i.sheetName === sheet.name)}
                  onChange={(next) => setConfigs((prev) => prev.map((c, i) => (i === index ? next : c)))}
                />
              ))}
              {issues.some((i) => i.sheetName === null) && (
                <Alert variant="destructive" data-testid="config-global-issues">
                  <AlertIcon><KeenIcon icon="information-2" /></AlertIcon>
                  <AlertDescription>
                    {issues.filter((i) => i.sheetName === null).map((i) => t(`rosterImport.configErrors.${i.code}`)).join('، ')}
                  </AlertDescription>
                </Alert>
              )}
              <div className="flex justify-between">
                <Button variant="outline" onClick={reset}>
                  <KeenIcon icon="arrow-right" />
                  {t('common.buttons.back')}
                </Button>
                <Button onClick={handlePreview} disabled={issues.length > 0 || previewing} data-testid="roster-preview">
                  <KeenIcon icon={previewing ? 'loading' : 'eye'} className={previewing ? 'animate-spin' : undefined} />
                  {t('rosterImport.sheets.preview')}
                </Button>
              </div>
            </>
          )}

          {step === 'preview' && preview && (
            <>
              <Alert variant="info" appearance="light">
                <AlertIcon><KeenIcon icon="information-2" /></AlertIcon>
                <AlertDescription>
                  {t('rosterImport.preview.order')}:{' '}
                  {executionOrder.map((c) => `«${c.sheetName.trim()}» (${t(`rosterImport.listTypes.${c.listType}`)})`).join(' ← ')}
                </AlertDescription>
              </Alert>

              {preview.map((sheet, index) => (
                <SheetSummaryCard key={sheet.sheetName} sheet={sheet} index={index} />
              ))}

              {commitError && (
                <Alert variant="destructive" data-testid="roster-commit-error">
                  <AlertIcon><KeenIcon icon="information-2" /></AlertIcon>
                  <AlertDescription>{commitError}</AlertDescription>
                </Alert>
              )}

              <div className="flex flex-wrap justify-between gap-2">
                <Button variant="outline" onClick={() => setStep('sheets')} disabled={committing}>
                  <KeenIcon icon="arrow-right" />
                  {t('rosterImport.preview.back')}
                </Button>
                <div className="flex gap-2">
                  <DownloadReportButton entries={allEntries(preview)} fileName={reportFileName('preview')} testId="roster-preview-download" />
                  <Button onClick={handleCommit} disabled={committing} data-testid="roster-commit">
                    <KeenIcon icon={committing ? 'loading' : 'check'} className={committing ? 'animate-spin' : undefined} />
                    {committing ? t('rosterImport.preview.committing') : t('rosterImport.preview.commit')}
                  </Button>
                </div>
              </div>
            </>
          )}

          {step === 'done' && committed && (
            <>
              {commitError && (
                <Alert variant="destructive" data-testid="roster-commit-error">
                  <AlertIcon><KeenIcon icon="information-2" /></AlertIcon>
                  <AlertDescription>{commitError}</AlertDescription>
                </Alert>
              )}
              <Alert variant="success" appearance="light" data-testid="roster-done">
                <AlertIcon><KeenIcon icon="check-circle" /></AlertIcon>
                <AlertContent>
                  <AlertTitle>{t('rosterImport.done.cardTitle')}</AlertTitle>
                  <AlertDescription>
                    {committed.map((s) => t('rosterImport.done.summary', { sheet: s.sheetName.trim() })).join(' · ')}
                  </AlertDescription>
                </AlertContent>
              </Alert>
              {committed.map((sheet, index) => (
                <SheetSummaryCard key={sheet.importId} sheet={sheet} index={index} />
              ))}
              <div className="flex flex-wrap justify-between gap-2">
                <DownloadReportButton entries={allEntries(committed)} fileName={reportFileName('result')} testId="roster-result-download" />
                <div className="flex gap-2">
                  <Button variant="outline" onClick={reset} data-testid="roster-import-another">{t('rosterImport.done.another')}</Button>
                  <Link href="/dashboard/personnel/roster-import/history">
                    <Button variant="outline">{t('rosterImport.done.toHistory')}</Button>
                  </Link>
                  <Link href="/dashboard/personnel">
                    <Button variant="primary">{t('rosterImport.done.toPersonnel')}</Button>
                  </Link>
                </div>
              </div>
            </>
          )}
        </div>
      </Container>
    </>
  )
}

function Stat({ label, value, testId, tone }: { label: string; value: number; testId: string; tone?: 'destructive' | 'warning' | 'success' }) {
  const toneClass = tone === 'destructive' ? 'text-destructive' : tone === 'warning' ? 'text-warning' : tone === 'success' ? 'text-success' : 'text-mono'
  return (
    <div className="rounded-lg border border-border px-3 py-2.5">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className={`text-xl font-semibold ${value > 0 ? toneClass : 'text-mono'}`} data-testid={testId}>
        {value.toLocaleString('fa-IR')}
      </p>
    </div>
  )
}

function SheetSummaryCard({ sheet, index }: { sheet: RosterSheetSummary; index: number }) {
  const { t } = useTranslation()
  const c = sheet.counts
  const problemEntries = sheet.entries
  const testPrefix = `sheet-summary-${sheet.listType}`

  return (
    <Card data-testid={testPrefix} data-index={index}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          «{sheet.sheetName.trim()}»
          <Badge variant="primary" appearance="light" size="sm">{t(`rosterImport.listTypes.${sheet.listType}`)}</Badge>
          <Badge variant="secondary" appearance="light" size="sm" dir="ltr">{sheet.listDate}</Badge>
        </CardTitle>
        <CardToolbar>
          <span className="text-xs text-muted-foreground">
            {t('rosterImport.preview.totalRows')}: {c.totalRows.toLocaleString('fa-IR')}
          </span>
        </CardToolbar>
      </CardHeader>
      <CardContent className="space-y-4">
        {sheet.listType !== 'ATTENDANCE' && 'removalAlarm' in sheet && sheet.removalAlarm && (
          <Alert variant="destructive" data-testid={`${testPrefix}-removal-alarm`}>
            <AlertIcon><KeenIcon icon="information-2" /></AlertIcon>
            <AlertContent>
              <AlertTitle>{t('rosterImport.preview.removalAlarmTitle')}</AlertTitle>
              <AlertDescription>
                {t('rosterImport.preview.removalAlarm', { sheet: sheet.sheetName.trim(), removed: c.removedCount, listed: sheet.listedBefore })}
              </AlertDescription>
            </AlertContent>
          </Alert>
        )}

        {sheet.listType === 'ATTENDANCE' ? (
          <>
            <Alert variant="warning" appearance="light">
              <AlertIcon><KeenIcon icon="information-2" /></AlertIcon>
              <AlertDescription>{t('rosterImport.preview.attendanceNote')}</AlertDescription>
            </Alert>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
              <Stat label={t('rosterImport.preview.absent')} value={'absentCount' in sheet ? sheet.absentCount : 0} testId={`${testPrefix}-absent`} tone="destructive" />
              <Stat label={t('rosterImport.preview.onMission')} value={'onMissionCount' in sheet ? sheet.onMissionCount : 0} testId={`${testPrefix}-on-mission`} />
              <Stat label={t('rosterImport.preview.resetToPresent')} value={'resetCount' in sheet ? sheet.resetCount : 0} testId={`${testPrefix}-reset`} tone="success" />
              <Stat label={t('rosterImport.preview.unmatched')} value={c.unmatchedCount} testId={`${testPrefix}-unmatched`} tone="warning" />
              <Stat label={t('rosterImport.preview.errors')} value={c.errorCount} testId={`${testPrefix}-errors`} tone="destructive" />
            </div>
          </>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            <Stat label={t('rosterImport.preview.created')} value={c.createdCount} testId={`${testPrefix}-created`} tone="success" />
            <Stat label={t('rosterImport.preview.updated')} value={c.updatedCount} testId={`${testPrefix}-updated`} />
            <Stat label={t('rosterImport.preview.removed')} value={c.removedCount} testId={`${testPrefix}-removed`} tone="destructive" />
            <Stat label={t('rosterImport.preview.errors')} value={c.errorCount} testId={`${testPrefix}-errors`} tone="destructive" />
            <Stat label={t('rosterImport.preview.warnings')} value={c.warningCount} testId={`${testPrefix}-warnings`} tone="warning" />
          </div>
        )}

        <div className="space-y-2">
          <p className="text-sm font-medium text-mono">{t('rosterImport.preview.problemRows')}</p>
          <ReportTable entries={problemEntries} testId={`${testPrefix}-report`} />
        </div>
      </CardContent>
    </Card>
  )
}
