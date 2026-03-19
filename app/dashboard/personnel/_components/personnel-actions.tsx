'use client'
import { useState } from 'react'
import Link from 'next/link'
import { KeenIcon } from '@/components/ui/keenicons'
import { Button } from '@/components/ui/button'
import { DeleteDialog } from './delete-dialog'

interface PersonnelActionsProps {
  id: string
  name: string
}

export function PersonnelActions({ id, name }: PersonnelActionsProps) {
  const [showDelete, setShowDelete] = useState(false)
  return (
    <>
      <div className="flex items-center gap-1">
        <Link href={`/dashboard/personnel/${id}`}>
          <Button variant="ghost" mode="icon" size="sm" title="مشاهده" aria-label="مشاهده">
            <KeenIcon icon="eye" className="text-sm" />
          </Button>
        </Link>
        <Link href={`/dashboard/personnel/${id}/edit`}>
          <Button variant="ghost" mode="icon" size="sm" title="ویرایش" aria-label="ویرایش">
            <KeenIcon icon="pencil" className="text-sm" />
          </Button>
        </Link>
        <Button variant="ghost" mode="icon" size="sm" title="حذف" aria-label="حذف"
          className="hover:text-destructive"
          onClick={() => setShowDelete(true)}
        >
          <KeenIcon icon="trash" className="text-sm" />
        </Button>
      </div>
      {showDelete && <DeleteDialog id={id} name={name} onClose={() => setShowDelete(false)} />}
    </>
  )
}
