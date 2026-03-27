'use client';

import { useState } from 'react';
import { SquarePen } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableRow } from '@/components/ui/table';

interface Props {
  personnel: {
    bankName?: string | null; bankAccount?: string | null; shebaNumber?: string | null;
  };
  onSave: (field: string, value: string) => Promise<void>;
}

export function EditBankInfo({ personnel: p, onSave }: Props) {
  const [editing, setEditing] = useState<string | null>(null);
  const [value, setValue] = useState('');
  const [loading, setLoading] = useState(false);

  function startEdit(field: string, current: string) { setEditing(field); setValue(current); }
  async function save() {
    if (!editing) return;
    setLoading(true); await onSave(editing, value);
    setLoading(false); setEditing(null);
  }

  function InlineEdit({ field, current }: { field: string; current: string }) {
    if (editing === field) return (
      <div className="flex items-center gap-1.5">
        <Input value={value} onChange={e => setValue(e.target.value)} className="h-8 text-sm w-44" dir="ltr" autoFocus />
        <Button size="sm" onClick={save} disabled={loading}>{loading ? '...' : 'ذخیره'}</Button>
        <Button size="sm" variant="ghost" onClick={() => setEditing(null)}>لغو</Button>
      </div>
    );
    return <Button variant="ghost" mode="icon" onClick={() => startEdit(field, current)}><SquarePen size={16} className="text-blue-500" /></Button>;
  }

  return (
    <Card className="min-w-full">
      <CardHeader>
        <CardTitle>اطلاعات بانکی</CardTitle>
      </CardHeader>
      <CardContent className="kt-scrollable-x-auto pb-3 p-0">
        <Table className="align-middle text-sm text-muted-foreground">
          <TableBody>
            <TableRow>
              <TableCell className="py-2.5 min-w-28 text-secondary-foreground font-normal">نام بانک</TableCell>
              <TableCell className="py-2.5 text-foreground font-normal min-w-48">{p.bankName ? `بانک ${p.bankName}` : '—'}</TableCell>
              <TableCell className="py-2.5 text-end"><InlineEdit field="bankName" current={p.bankName ?? ''} /></TableCell>
            </TableRow>
            <TableRow>
              <TableCell className="py-2.5 text-secondary-foreground font-normal">شماره حساب</TableCell>
              <TableCell className="py-2.5 text-foreground font-normal" dir="ltr">{p.bankAccount || '—'}</TableCell>
              <TableCell className="py-2.5 text-end"><InlineEdit field="bankAccount" current={p.bankAccount ?? ''} /></TableCell>
            </TableRow>
            <TableRow>
              <TableCell className="py-3 text-secondary-foreground font-normal">شماره شبا</TableCell>
              <TableCell className="py-3 text-secondary-foreground text-sm font-normal" dir="ltr">{p.shebaNumber || '—'}</TableCell>
              <TableCell className="py-3 text-end"><InlineEdit field="shebaNumber" current={p.shebaNumber ?? ''} /></TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
