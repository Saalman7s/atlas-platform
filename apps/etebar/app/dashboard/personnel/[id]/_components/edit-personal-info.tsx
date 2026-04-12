'use client';

import { useState } from 'react';
import { SquarePen } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableRow } from '@/components/ui/table';
import { JalaliDatePicker } from '@/components/ui/jalali-date-picker';
import { toJalali } from '@atlas/persian-date';

const genderLabel: Record<string, string> = { MALE: 'مرد', FEMALE: 'زن' };
const statusVariant: Record<string, 'success' | 'secondary' | 'warning'> = {
  ACTIVE: 'success', INACTIVE: 'secondary', SUSPENDED: 'warning', RETIRED: 'secondary',
};
const statusLabel: Record<string, string> = {
  ACTIVE: 'فعال', INACTIVE: 'غیرفعال', SUSPENDED: 'تعلیق', RETIRED: 'بازنشسته',
};

interface Props {
  personnel: {
    personnelCode: string; nationalCode: string; firstName: string; lastName: string;
    fatherName?: string | null; birthDate?: string | null; gender: string;
    mobile: string; phone?: string | null; email?: string | null; status: string;
  };
  onSave: (field: string, value: string) => Promise<void>;
}

export function EditPersonalInfo({ personnel: p, onSave }: Props) {
  const [editing, setEditing] = useState<string | null>(null);
  const [value, setValue] = useState('');
  const [loading, setLoading] = useState(false);

  function startEdit(field: string, current: string) { setEditing(field); setValue(current); }
  async function save() {
    if (!editing) return;
    setLoading(true);
    await onSave(editing, value);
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

  const rows = [
    { field: 'firstName', label: 'نام', value: `${p.firstName} ${p.lastName}`, editField: 'firstName', editVal: p.firstName },
    { field: 'nationalCode', label: 'کد ملی', value: p.nationalCode, ltr: true },
    { field: 'personnelCode', label: 'کد پرسنلی', value: p.personnelCode, ltr: true },
    { field: 'fatherName', label: 'نام پدر', value: p.fatherName ?? '—' },
    { field: 'birthDate', label: 'تاریخ تولد', value: p.birthDate ? toJalali(p.birthDate) : '—', editVal: p.birthDate ?? '', isDate: true },
    { field: 'gender', label: 'جنسیت', value: genderLabel[p.gender] ?? p.gender },
  ];

  return (
    <Card className="min-w-full">
      <CardHeader>
        <CardTitle>اطلاعات شخصی</CardTitle>
        <Badge variant={statusVariant[p.status] ?? 'secondary'} appearance="light" size="sm">
          {statusLabel[p.status] ?? p.status}
        </Badge>
      </CardHeader>
      <CardContent className="kt-scrollable-x-auto pb-3 p-0">
        <Table className="align-middle text-sm text-muted-foreground">
          <TableBody>
            {rows.map(row => (
              <TableRow key={row.field}>
                <TableCell className="py-2.5 min-w-28 text-secondary-foreground font-normal">{row.label}</TableCell>
                <TableCell className="py-2.5 text-foreground font-normal min-w-48" dir={row.ltr ? 'ltr' : undefined}>{row.value}</TableCell>
                <TableCell className="py-2.5 text-end">
                  <InlineEdit field={row.field} current={row.editVal ?? (row.ltr ? row.value : row.value)} ltr={row.ltr} isDate={row.isDate} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
