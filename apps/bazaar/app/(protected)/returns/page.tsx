'use client'

import { useState } from 'react'
import { Button, Container, KeenIcon, Toolbar, ToolbarActions, ToolbarHeading, ToolbarTitle } from '@atlas/ui'
import { ReturnList } from './components/return-list'
import { ReturnForm } from './components/return-form'
import { CancelInvoiceDialog } from './components/cancel-invoice-dialog'

type View = 'list' | 'new'

export default function ReturnsPage() {
  const [view, setView] = useState<View>('list')
  const [cancelOpen, setCancelOpen] = useState(false)

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>مرجوعی و ابطال</ToolbarTitle>
            <p className="text-sm text-muted-foreground">
              {view === 'list' ? 'فهرست مرجوعی‌های ثبت‌شده' : 'ثبت مرجوعی جدید'}
            </p>
          </ToolbarHeading>
          <ToolbarActions>
            {view === 'list' ? (
              <>
                <Button variant="outline" size="sm" onClick={() => setCancelOpen(true)}>
                  <KeenIcon icon="cross-circle" className="me-2 size-4" />
                  ابطال فاکتور
                </Button>
                <Button variant="primary" size="sm" onClick={() => setView('new')}>
                  <KeenIcon icon="arrow-circle-left" className="me-2 size-4" />
                  مرجوعی جدید
                </Button>
              </>
            ) : (
              <Button variant="outline" size="sm" onClick={() => setView('list')}>
                <KeenIcon icon="arrow-right" className="me-2 size-4" />
                بازگشت به فهرست
              </Button>
            )}
          </ToolbarActions>
        </Toolbar>
      </Container>

      <Container>
        {view === 'list' ? (
          <ReturnList />
        ) : (
          <ReturnForm onSuccess={() => setView('list')} />
        )}
      </Container>

      <CancelInvoiceDialog open={cancelOpen} onOpenChange={setCancelOpen} />
    </>
  )
}
