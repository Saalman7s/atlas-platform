'use client';

import { useState } from 'react';
import { SquarePen } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Table, TableBody, TableCell, TableRow } from '@/components/ui/table';

interface Props {
  personnel: {
    mobile: string; phone?: string | null; email?: string | null;
    city?: string | null; province?: string | null;
    postalCode?: string | null; address?: string | null;
  };
  onSave: (field: string, value: string) => Promise<void>;
}

export function EditContactInfo({ personnel: p, onSave }: Props) {
  const [editing, setEditing] = useState<string | null>(null);
  const [value, setValue] = useState('');
  const [loading, setLoading] = useState(false);

  function startEdit(field: string, current: string) { setEditing(field); setValue(current); }
  async function save() {
    if (!editing) return;
    setLoading(true); await onSave(editing, value);
    setLoading(false); setEditing(null);
  }

  function InlineEdit({ field, current, ltr }: { field: string; current: string; ltr?: boolean }) {
    if (editing === field) return (
      <div className="flex items-center gap-1.5">
        <Input value={value} onChange={e => setValue(e.target.value)} className="h-8 text-sm w-44" dir={ltr ? 'ltr' : undefined} autoFocus />
        <Button size="sm" onClick={save} disabled={loading}>{loading ? '...' : 'ذخیره'}</Button>
        <Button size="sm" variant="ghost" onClick={() => setEditing(null)}>لغو</Button>
      </div>
    );
    return <Button variant="ghost" mode="icon" onClick={() => startEdit(field, current)}><SquarePen size={16} className="text-blue-500" /></Button>;
  }

  return (
    <Card className="min-w-full">
      <CardHeader>
        <CardTitle>اطلاعات تماس و آدرس</CardTitle>
        <div className="flex items-center gap-2">
          <Label className="text-sm">فعال</Label>
          <Switch defaultChecked size="sm" />
        </div>
      </CardHeader>
      <CardContent className="kt-scrollable-x-auto pb-3 p-0">
        <Table className="align-middle text-sm text-muted-foreground">
          <TableBody>
            <TableRow>
              <TableCell className="py-2.5 min-w-28 text-secondary-foreground font-normal">موبایل</TableCell>
              <TableCell className="py-2.5 text-foreground font-normal min-w-48" dir="ltr">{p.mobile}</TableCell>
              <TableCell className="py-2.5 text-end"><InlineEdit field="mobile" current={p.mobile} ltr /></TableCell>
            </TableRow>
            <TableRow>
              <TableCell className="py-2.5 text-secondary-foreground font-normal">تلفن</TableCell>
              <TableCell className="py-2.5 text-foreground font-normal" dir="ltr">{p.phone || '—'}</TableCell>
              <TableCell className="py-2.5 text-end"><InlineEdit field="phone" current={p.phone ?? ''} ltr /></TableCell>
            </TableRow>
            <TableRow>
              <TableCell className="py-2.5 text-secondary-foreground font-normal">ایمیل</TableCell>
              <TableCell className="py-2.5 text-foreground font-normal" dir="ltr">{p.email || '—'}</TableCell>
              <TableCell className="py-2.5 text-end"><InlineEdit field="email" current={p.email ?? ''} ltr /></TableCell>
            </TableRow>
            <TableRow>
              <TableCell className="py-2.5 text-secondary-foreground font-normal">استان</TableCell>
              <TableCell className="py-2.5 text-foreground font-normal">{p.province || '—'}</TableCell>
              <TableCell className="py-2.5 text-end"><InlineEdit field="province" current={p.province ?? ''} /></TableCell>
            </TableRow>
            <TableRow>
              <TableCell className="py-2.5 text-secondary-foreground font-normal">شهر</TableCell>
              <TableCell className="py-2.5 text-foreground font-normal">{p.city || '—'}</TableCell>
              <TableCell className="py-2.5 text-end"><InlineEdit field="city" current={p.city ?? ''} /></TableCell>
            </TableRow>
            <TableRow>
              <TableCell className="py-2.5 text-secondary-foreground font-normal">کد پستی</TableCell>
              <TableCell className="py-2.5 text-foreground font-normal" dir="ltr">{p.postalCode || '—'}</TableCell>
              <TableCell className="py-2.5 text-end"><InlineEdit field="postalCode" current={p.postalCode ?? ''} ltr /></TableCell>
            </TableRow>
            <TableRow>
              <TableCell className="py-3 text-secondary-foreground font-normal">آدرس</TableCell>
              <TableCell className="py-3 text-foreground font-normal">{p.address || '—'}</TableCell>
              <TableCell className="py-3 text-end"><InlineEdit field="address" current={p.address ?? ''} /></TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
