'use client'

import { useState } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogBody, DialogFooter } from '@atlas/ui'
import { Button } from '@atlas/ui'
import { Input } from '@atlas/ui'
import { Label } from '@atlas/ui'
import { useTranslation } from '@/hooks/useTranslation'
import { useUpdateShareQuantity } from '@/hooks/use-shares'
import type { ShareRow } from './shares-table'

export function EditShareDialog({ row, onClose }: { row: ShareRow; onClose: () => void }) {
  const { t } = useTranslation()
  const [quantity, setQuantity] = useState(String(row.quantity))
  const [workPlace, setWorkPlace] = useState(row.workPlace ?? '')
  const [initialQuantity, setInitialQuantity] = useState(row.initialQuantity ?? '')
  const mutation = useUpdateShareQuantity()

  return (
    <Dialog open onOpenChange={(v) => { if (!v) onClose() }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {t('shares.editDialog.title', { name: `${row.personnel?.firstName ?? ''} ${row.personnel?.lastName ?? ''}` })}
          </DialogTitle>
        </DialogHeader>
        <DialogBody className="space-y-4">
          <div className="space-y-1.5">
            <Label>{t('shares.editDialog.quantity')}</Label>
            <Input type="number" min={0} value={quantity} onChange={(e) => setQuantity(e.target.value)} dir="ltr" data-testid="edit-share-quantity" />
          </div>
          <div className="space-y-1.5">
            <Label>{t('shares.editDialog.initialQuantity')}</Label>
            <Input type="number" min={0} step="0.01" value={initialQuantity} onChange={(e) => setInitialQuantity(e.target.value)} dir="ltr" data-testid="edit-share-initial-quantity" />
          </div>
          <div className="space-y-1.5">
            <Label>{t('shares.editDialog.workPlace')}</Label>
            <Input value={workPlace} onChange={(e) => setWorkPlace(e.target.value)} data-testid="edit-share-workplace" />
          </div>
        </DialogBody>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>{t('common.buttons.cancel')}</Button>
          <Button
            variant="primary"
            disabled={mutation.isPending}
            onClick={() => mutation.mutate(
              {
                personnelId: row.personnelId,
                quantity: Number(quantity),
                workPlace: workPlace || null,
                initialQuantity: initialQuantity === '' ? null : Number(initialQuantity),
              },
              { onSuccess: onClose },
            )}
            data-testid="save-edit-share"
          >
            {mutation.isPending ? `${t('common.buttons.save')}...` : t('common.buttons.save')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
