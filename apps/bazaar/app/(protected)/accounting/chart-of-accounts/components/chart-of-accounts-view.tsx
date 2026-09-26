// فاز ۲۴ گام ۱ / کارت ۵ — دو نما روی یک داده: درختی و جدولی (بند «آنچه صفحه باید داشته باشد»).
'use client'

import { useState } from 'react'
import { Button, KeenIcon, Skeleton, Tabs, TabsContent, TabsList, TabsTrigger } from '@atlas/ui'
import { useAccountTree } from '../hooks/use-accounts'
import { AccountFormSheet } from './account-form-sheet'
import { AccountTable } from './account-table'
import { AccountTree } from './account-tree'
import { DefaultChartDialog } from './default-chart-dialog'

export function ChartOfAccountsView() {
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [isDefaultChartOpen, setIsDefaultChartOpen] = useState(false)
  const { data, isLoading } = useAccountTree()

  const allAccounts = data?.data?.items ?? []
  const chartVariant = data?.data?.chartVariant ?? null
  const isEmpty = !isLoading && allAccounts.length === 0

  return (
    <div className="space-y-5 lg:space-y-9">
      <div className="flex items-center flex-wrap gap-2.5 justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-xl font-bold text-foreground">سرفصل حساب‌ها</h1>
          <span className="text-sm text-muted-foreground">
            کدینگ چهارسطحی حساب‌ها — گروه، کل و معین (تفصیلی از بخش «ابعاد تفصیلی شناور»)
          </span>
        </div>
        <div className="flex items-center gap-2">
          {isEmpty && (
            <Button variant="mono" onClick={() => setIsDefaultChartOpen(true)}>
              <KeenIcon icon="setting-4" className="size-4" />
              ایجاد کدینگ پیش‌فرض
            </Button>
          )}
          <Button variant="primary" onClick={() => setIsCreateOpen(true)} disabled={isLoading}>
            <KeenIcon icon="plus" className="size-4" />
            حساب جدید
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-10 w-full" />
          ))}
        </div>
      ) : (
        <Tabs defaultValue="tree">
          <TabsList>
            <TabsTrigger value="tree">نمای درختی</TabsTrigger>
            <TabsTrigger value="table">نمای جدولی</TabsTrigger>
          </TabsList>
          <TabsContent value="tree" className="pt-3">
            <AccountTree chartVariant={chartVariant} />
          </TabsContent>
          <TabsContent value="table" className="pt-3">
            <AccountTable allAccounts={allAccounts} chartVariant={chartVariant} />
          </TabsContent>
        </Tabs>
      )}

      <AccountFormSheet
        mode="new"
        open={isCreateOpen}
        onOpenChange={setIsCreateOpen}
        allAccounts={allAccounts}
        chartVariant={chartVariant}
      />

      <DefaultChartDialog open={isDefaultChartOpen} onOpenChange={setIsDefaultChartOpen} />
    </div>
  )
}
