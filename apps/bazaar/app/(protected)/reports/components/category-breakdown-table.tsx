'use client'

import { useMemo, useState } from 'react'
import { Card, CardContent, CardHeader, CardHeading, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@atlas/ui'
import { useMoney } from '@/hooks/use-money'
import { buildCategoryRollup, flattenCategoryTree, type CategoryTreeNode } from '@/lib/reports/category-rollup'
import type { CategoryBreakdownRow } from '../types'

// کارت ۱۶: وقتی داده path دارند، درخت قابل‌انبساط نمایش داده می‌شود؛
// وگرنه (قبل از کارت ۲۹) جدول مسطح قدیم حفظ می‌شود (سازگاری با گذشته).
type RowWithPath = CategoryBreakdownRow & { path?: string }

interface Props { rows: RowWithPath[] }

export function CategoryBreakdownTable({ rows }: Props) {
  const { formatMoney: fmt } = useMoney()

  // بررسی وجود path — اگر همهٔ ردیف‌ها path داشتند، درخت می‌سازیم
  const hasPath = rows.length > 0 && rows.every((r) => typeof r.path === 'string' && r.path.length > 0)

  if (hasPath) {
    return <TreeBreakdownTable rows={rows as (CategoryBreakdownRow & { path: string })[]} fmt={fmt} />
  }

  // نمایش مسطح (قبل از کارت ۲۹ یا داده بدون path)
  return (
    <Card>
      <CardHeader>
        <CardHeading>تفکیک دسته‌بندی</CardHeading>
      </CardHeader>
      <CardContent className="p-0">
        {rows.length === 0 ? (
          <div className="py-10 text-center text-sm text-muted-foreground">داده‌ای در این بازه ثبت نشده است.</div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>دسته‌بندی</TableHead>
                <TableHead className="text-end">جمع فروش</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => (
                <TableRow key={row.categoryId}>
                  <TableCell className="text-sm">{row.categoryName}</TableCell>
                  <TableCell className="text-end font-mono text-sm">{fmt(row.totalAmount)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  )
}

// ─── نمایش درختی با انبساط/جمع‌شدن ───────────────────────────────────────────

interface TreeProps {
  rows: (CategoryBreakdownRow & { path: string })[]
  fmt: (n: number) => string
}

function TreeBreakdownTable({ rows, fmt }: TreeProps) {
  const tree = useMemo(
    () =>
      buildCategoryRollup(
        rows.map((r) => ({ categoryPath: r.path, categoryName: r.categoryName, amount: r.totalAmount })),
      ),
    [rows],
  )
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set())

  function toggle(path: string) {
    setCollapsed((prev) => {
      const next = new Set(prev)
      if (next.has(path)) next.delete(path)
      else next.add(path)
      return next
    })
  }

  function renderNodes(nodes: CategoryTreeNode[]): React.ReactNode {
    return nodes.map((node) => {
      const hasChildren = node.children.length > 0
      const isCollapsed = collapsed.has(node.path)
      const indent = node.depth * 1.25

      return (
        <>
          <TableRow key={node.path} className={node.depth === 0 ? 'bg-muted/30' : undefined}>
            <TableCell className="text-sm" style={{ paddingInlineStart: `${indent + 0.75}rem` }}>
              <span className="flex items-center gap-1.5">
                {hasChildren && (
                  <button
                    type="button"
                    onClick={() => toggle(node.path)}
                    className="text-muted-foreground hover:text-foreground transition-colors"
                    aria-label={isCollapsed ? 'بازکردن' : 'بستن'}
                  >
                    <span className={`inline-block transition-transform ${isCollapsed ? '' : 'rotate-90'}`}>▶</span>
                  </button>
                )}
                {!hasChildren && <span className="size-4" />}
                {node.categoryName || <span className="text-muted-foreground italic">بدون نام</span>}
              </span>
            </TableCell>
            <TableCell className="text-end font-mono text-sm">
              {hasChildren && node.directTotal > 0 ? (
                <span className="flex flex-col items-end gap-0.5">
                  <span>{fmt(node.subtreeTotal)}</span>
                  <span className="text-xs text-muted-foreground">مستقیم: {fmt(node.directTotal)}</span>
                </span>
              ) : (
                fmt(node.subtreeTotal)
              )}
            </TableCell>
          </TableRow>
          {!isCollapsed && renderNodes(node.children)}
        </>
      )
    })
  }

  const flat = flattenCategoryTree(tree)
  if (flat.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardHeading>تفکیک دسته‌بندی</CardHeading>
        </CardHeader>
        <CardContent>
          <div className="py-10 text-center text-sm text-muted-foreground">داده‌ای در این بازه ثبت نشده است.</div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardHeading>تفکیک دسته‌بندی</CardHeading>
      </CardHeader>
      <CardContent className="p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>دسته‌بندی</TableHead>
              <TableHead className="text-end">جمع فروش</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>{renderNodes(tree)}</TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}
