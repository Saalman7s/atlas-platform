'use client';

import { useState } from 'react';
import { SquarePen } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Table, TableBody, TableCell, TableRow } from '@/components/ui/table';
import { JalaliDatePicker } from '@/components/ui/jalali-date-picker';
import { toJalali } from '@atlas/persian-date';

const empTypeLabel: Record<string, string> = {
  PERMANENT: 'رسمی', CONTRACT: 'قراردادی', TEMPORARY: 'پیمانی', HOURLY: 'ساعتی',
};

interface Props {
  personnel: {
    department?: string | null; position?: string | null;
    employmentType: string; employmentDate?: string | null;
    monthlyLimit: unknown; currentDebt: unknown;
  };
  onSave: (field: string, value: string) => Promise<void>;
}

function fmt(n: unknown) {
  if (!n || Number(n) === 0) return '۰';
  return new Intl.NumberFormat('fa-IR').format(Number(n));
}

export function EditWorkInfo({ personnel: p, onSave }: Props) {
  const [editing, setEditing] = useState<string | null>(null);
  const [value, setValue] = useState('');
  const [loading, setLoading] = useState(false);

  function startEdit(field: string, current: string) { setEditing(field); setValue(current); }
  async function save() {
    if (!editing) return;
    setLoading(true); await onSave(editing, value);
    setLoading(false); setEditing(null);
  }

  function InlineEdit({ field, current, ltr, isDate }: { field: string; current: string; ltr?: boolean; isDate?: boolean }) {
    if (editing === field) return (
      <div className="flex items-center gap-1.5">
        {isDate ? (
          <JalaliDatePicker value={value} onChange={(v) => setValue(v)} className="w-44" />
        ) : (
          <Input value={value} onChange={e => setValue(e.target.value)} className="h-8 text-sm w-44" dir={ltr ? 'ltr' : undefined} autoFocus />
        )}
        <Button size="sm" onClick={save} disabled={loading}>{loading ? '...' : 'ذخیره'}</Button>
        <Button size="sm" variant="ghost" onClick={() => setEditing(null)}>لغو</Button>
      </div>
    );
    return <Button variant="ghost" mode="icon" onClick={() => startEdit(field, current)}><SquarePen size={16} className="text-blue-500" /></Button>;
  }

  const empDate = p.employmentDate ? toJalali(p.employmentDate) : '—';

  return (
    <Card className="min-w-full">
      <CardHeader>
        <CardTitle>اطلاعات شغلی</CardTitle>
        <div className="flex items-center gap-2">
          <Label className="text-sm">نوع استخدام</Label>
          <Badge variant="secondary" appearance="light" size="sm">
            {empTypeLabel[p.employmentType] ?? p.employmentType}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="kt-scrollable-x-auto pb-3 p-0">
        <Table className="align-middle text-sm text-muted-foreground">
          <TableBody>
            <TableRow>
              <TableCell className="py-2.5 min-w-36 text-secondary-foreground font-normal">واحد سازمانی</TableCell>
              <TableCell className="py-2.5 text-foreground font-normal min-w-48">{p.department || '—'}</TableCell>
              <TableCell className="py-2.5 text-end"><InlineEdit field="department" current={p.department ?? ''} /></TableCell>
            </TableRow>
            <TableRow>
              <TableCell className="py-2.5 text-secondary-foreground font-normal">پست سازمانی</TableCell>
              <TableCell className="py-2.5 text-foreground font-normal">{p.position || '—'}</TableCell>
              <TableCell className="py-2.5 text-end"><InlineEdit field="position" current={p.position ?? ''} /></TableCell>
            </TableRow>
            <TableRow>
              <TableCell className="py-2.5 text-secondary-foreground font-normal">تاریخ استخدام</TableCell>
              <TableCell className="py-2.5 text-foreground font-normal">{empDate}</TableCell>
              <TableCell className="py-2.5 text-end"><InlineEdit field="employmentDate" current={p.employmentDate ?? ''} isDate /></TableCell>
            </TableRow>
            <TableRow>
              <TableCell className="py-2.5 text-secondary-foreground font-normal">سقف اعتبار ماهانه</TableCell>
              <TableCell className="py-2.5 text-primary font-medium" colSpan={2}>
                {Number(p.monthlyLimit) > 0 ? <>{fmt(p.monthlyLimit)} ریال</> : <span className="text-muted-foreground text-xs">از پرونده اعتباری تعیین می‌شود</span>}
              </TableCell>
            </TableRow>
            <TableRow>
              <TableCell className="py-2.5 text-secondary-foreground font-normal">بدهی فعلی</TableCell>
              <TableCell className="py-2.5 text-destructive font-medium">{fmt(p.currentDebt)} ریال</TableCell>
              <TableCell />
            </TableRow>
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
