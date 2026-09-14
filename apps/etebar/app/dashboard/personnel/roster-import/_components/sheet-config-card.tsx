'use client'

import { Badge, Card, CardContent, CardHeader, CardTitle, Input, Label } from '@atlas/ui'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@atlas/ui'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@atlas/ui'
import { useTranslation } from '@/hooks/useTranslation'
import { detectColumnMapping } from '@/lib/personnel/roster-import/detect'
import type { ConfigIssue } from '@/lib/personnel/roster-import/plan-workbook'
import {
  ROSTER_LIST_TYPES,
  type RawSheet,
  type RosterField,
  type RosterListType,
  type RosterSheetConfig,
} from '@/lib/personnel/roster-import/types'

const IGNORE = '__IGNORE__'
const NOT_MAPPED = '__NONE__'
const SAMPLE_ROWS = 3

const LIST_FIELDS: RosterField[] = ['personnelCode', 'nationalCode', 'fullName', 'firstName', 'lastName', 'position', 'contractorName', 'contractorContractNo']
const ATTENDANCE_FIELDS: RosterField[] = ['personnelCode', 'fullName', 'attendance']

function cellLabel(value: unknown): string {
  return value == null ? '' : String(value).trim()
}

export function SheetConfigCard({
  index,
  sheet,
  config,
  issues,
  onChange,
}: {
  index: number
  sheet: RawSheet
  config: RosterSheetConfig
  issues: ConfigIssue[]
  onChange: (config: RosterSheetConfig) => void
}) {
  const { t } = useTranslation()
  const header = sheet.rows[config.headerRowIndex] ?? []
  const width = Math.max(header.length, ...sheet.rows.map((r) => r.length), 0)
  const dataRows = sheet.rows.slice(config.headerRowIndex + 1)
  const fields = config.listType === 'ATTENDANCE' ? ATTENDANCE_FIELDS : LIST_FIELDS
  const ignored = config.listType === null

  function setListType(value: string) {
    const listType = value === IGNORE ? null : (value as RosterListType)
    onChange({ ...config, listType, mapping: detectColumnMapping(sheet.rows, config.headerRowIndex, listType) })
  }

  function setHeaderRow(oneBased: number) {
    const headerRowIndex = Math.max(0, Math.min(sheet.rows.length - 1, oneBased - 1))
    onChange({ ...config, headerRowIndex, mapping: detectColumnMapping(sheet.rows, headerRowIndex, config.listType) })
  }

  function setMapping(field: RosterField, value: string) {
    const mapping = { ...config.mapping }
    if (value === NOT_MAPPED) delete mapping[field]
    else mapping[field] = Number(value)
    onChange({ ...config, mapping })
  }

  const columnOption = (col: number) => {
    const name = cellLabel(header[col]) || t('rosterImport.sheets.unnamedColumn')
    const sample = dataRows.map((r) => cellLabel(r[col])).find(Boolean)
    return `${t('rosterImport.sheets.column', { index: col + 1 })}: ${name}${sample ? ` — ${sample}` : ''}`
  }

  return (
    <Card data-testid={`sheet-card-${index}`} className={ignored ? 'opacity-70' : undefined}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <SheetName name={sheet.name} />
          <Badge variant="secondary" appearance="light" size="sm">
            {t('rosterImport.sheets.rows', { count: dataRows.length })}
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <Label>{t('rosterImport.sheets.listType')}</Label>
            <Select value={config.listType ?? IGNORE} onValueChange={setListType}>
              <SelectTrigger data-testid={`sheet-type-${index}`}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {ROSTER_LIST_TYPES.map((type) => (
                  <SelectItem key={type} value={type}>{t(`rosterImport.listTypes.${type}`)}</SelectItem>
                ))}
                <SelectItem value={IGNORE}>{t('rosterImport.sheets.ignore')}</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>{t('rosterImport.sheets.listDate')}</Label>
            <Input
              value={config.listDate}
              onChange={(e) => onChange({ ...config, listDate: e.target.value.trim() })}
              placeholder="1405/06/11"
              dir="ltr"
              className="text-left"
              disabled={ignored}
              data-testid={`sheet-date-${index}`}
            />
          </div>
          <div className="space-y-1.5">
            <Label>{t('rosterImport.sheets.headerRow')}</Label>
            <Input
              type="number"
              min={1}
              value={config.headerRowIndex + 1}
              onChange={(e) => setHeaderRow(Number(e.target.value) || 1)}
              dir="ltr"
              className="text-left"
              disabled={ignored}
              data-testid={`sheet-header-row-${index}`}
            />
          </div>
        </div>

        {!ignored && (
          <>
            <div className="space-y-2">
              <p className="text-sm font-medium text-mono">{t('rosterImport.sheets.mapping')}</p>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                {fields.map((field) => (
                  <div key={field} className="space-y-1">
                    <Label className="text-xs">{t(`rosterImport.fields.${field}`)}</Label>
                    <Select
                      value={config.mapping[field] === undefined ? NOT_MAPPED : String(config.mapping[field])}
                      onValueChange={(v) => setMapping(field, v)}
                    >
                      <SelectTrigger size="sm" data-testid={`sheet-mapping-${index}-${field}`}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value={NOT_MAPPED}>{t('rosterImport.sheets.notMapped')}</SelectItem>
                        {Array.from({ length: width }, (_, col) => (
                          <SelectItem key={col} value={String(col)}>{columnOption(col)}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-sm font-medium text-mono">{t('rosterImport.sheets.sample')}</p>
              <div className="overflow-x-auto rounded-lg border border-border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      {Array.from({ length: width }, (_, col) => (
                        <TableHead key={col} className="whitespace-nowrap">
                          {cellLabel(header[col]) || t('rosterImport.sheets.unnamedColumn')}
                        </TableHead>
                      ))}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {dataRows.slice(0, SAMPLE_ROWS).map((r, i) => (
                      <TableRow key={i}>
                        {Array.from({ length: width }, (_, col) => (
                          <TableCell key={col} className="whitespace-nowrap text-xs">{cellLabel(r[col])}</TableCell>
                        ))}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>
          </>
        )}

        {issues.length > 0 && (
          <ul className="text-sm text-destructive list-disc ps-5 space-y-0.5" data-testid={`sheet-issues-${index}`}>
            {issues.map((issue) => (
              <li key={issue.code}>{t(`rosterImport.configErrors.${issue.code}`)}</li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}

/** نام برگه بدون فاصلهٔ انتهایی برای نمایش — config همان نام دقیق (با فاصله) را به API می‌فرستد */
function SheetName({ name }: { name: string }) {
  return <span className="text-mono">«{name.trim()}»</span>
}
