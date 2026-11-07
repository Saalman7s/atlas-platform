'use client';

import { useState } from 'react';
import { SquarePen } from 'lucide-react';
import { latinDigitsValue } from '@/lib/input-normalizers';
import { Badge } from '@atlas/ui';
import { Button } from '@atlas/ui';
import { Card, CardContent, CardHeader, CardTitle } from '@atlas/ui';
import { Input } from '@atlas/ui';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@atlas/ui';
import { Popover, PopoverContent, PopoverTrigger } from '@atlas/ui';
import { Table, TableBody, TableCell, TableRow } from '@atlas/ui';
import { JalaliDatePicker } from '@atlas/ui';
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel, AlertDialogAction } from '@atlas/ui';
import { toJalali } from '@atlas/persian-date';
import { genderLabels, personnelStatusLabels, personnelStatusVariants } from '@/lib/constants/personnel';
import { useTranslation } from '@/hooks/useTranslation';

// Source: apps/etebar/app/dashboard/personnel/_components/personnel-form.tsx (adapted for inline edit)

// فیلدهایی که تغییرشان snapshot احراز هویت را باطل می‌کند (IDENTITY_VERIFICATION.md §۷.۷)
const IDENTITY_SENSITIVE_FIELDS = new Set(['nationalCode', 'birthDate', 'mobile']);

interface Props {
  personnel: {
    personnelCode: string; nationalCode: string; firstName: string; lastName: string;
    fatherName?: string | null; birthDate?: string | null; gender: string;
    mobile?: string | null; phone?: string | null; email?: string | null; status: string;
    identityVerifiedAt?: string | null; mobileVerifiedAt?: string | null;
  };
  onSave: (field: string, value: string) => Promise<void>;
}

export function EditPersonalInfo({ personnel: p, onSave }: Props) {
  const { t } = useTranslation();
  const [editing, setEditing] = useState<string | null>(null);
  const [value, setValue] = useState('');
  const [loading, setLoading] = useState(false);
  const [datePickerOpen, setDatePickerOpen] = useState(false);
  const [confirmField, setConfirmField] = useState<string | null>(null);

  const isIdentityVerified = !!(p.identityVerifiedAt || p.mobileVerifiedAt);

  function startEdit(field: string, current: string | null) { setEditing(field); setValue(current || ''); }

  async function doSave() {
    if (!editing) return;
    setLoading(true);
    await onSave(editing, value);
    setLoading(false); setEditing(null);
    setDatePickerOpen(false);
  }

  function save() {
    if (editing && IDENTITY_SENSITIVE_FIELDS.has(editing) && isIdentityVerified) {
      setConfirmField(editing);
      return;
    }
    doSave();
  }

  function InlineEdit({
    field,
    current,
    ltr,
    numeric,
    isDate,
    isSelect,
    selectOptions
  }: {
    field: string;
    current: string | null;
    ltr?: boolean;
    /** وقتی true است، ارقام فارسی/عربی هنگام تایپ به لاتین تبدیل می‌شوند (ETB-M15-07) */
    numeric?: boolean;
    isDate?: boolean;
    isSelect?: boolean;
    selectOptions?: { value: string; label: string }[];
  }) {
    if (editing === field) return (
      <div className="flex items-center gap-1.5">
        {isDate ? (
          <Popover open={datePickerOpen} onOpenChange={setDatePickerOpen}>
            <PopoverTrigger asChild>
              <Button variant="outline" size="sm" className="w-44 justify-start text-start font-normal">
                {value ? toJalali(value) : 'انتخاب تاریخ'}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0 z-[100]" align="start" side="bottom" sideOffset={4}>
              <JalaliDatePicker value={value} onChange={(v) => setValue(v)} />
            </PopoverContent>
          </Popover>
        ) : isSelect && selectOptions ? (
          <Select value={value} onValueChange={setValue}>
            <SelectTrigger className="h-8 text-sm w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {selectOptions.map(opt => (
                <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        ) : (
          <Input
            value={value}
            onChange={e => setValue(numeric ? latinDigitsValue(e.target.value) : e.target.value)}
            className="h-8 text-sm w-44"
            dir={ltr ? 'ltr' : undefined}
            inputMode={numeric ? 'numeric' : undefined}
            autoFocus
          />
        )}
        <Button size="sm" onClick={save} disabled={loading}>{loading ? '...' : 'ذخیره'}</Button>
        <Button size="sm" variant="ghost" onClick={() => setEditing(null)}>لغو</Button>
      </div>
    );
    return (
      <Button 
        variant="ghost" 
        size="sm"
        className="h-8 w-8 p-0"
        onClick={() => {
          startEdit(field, current || '');
          if (isDate) setDatePickerOpen(true);
        }}
      >
        <SquarePen size={16} className="text-blue-500" />
      </Button>
    );
  }

  const rows = [
    { field: 'firstName', label: 'نام', value: p.firstName || '—', editVal: p.firstName || '' },
    { field: 'lastName', label: 'نام خانوادگی', value: p.lastName || '—', editVal: p.lastName || '' },
    { field: 'nationalCode', label: 'کد ملی', value: p.nationalCode || '—', editVal: p.nationalCode || '', ltr: true, numeric: true },
    { field: 'personnelCode', label: 'کد پرسنلی', value: p.personnelCode || '—', editVal: p.personnelCode || '', ltr: true, numeric: true },
    { field: 'fatherName', label: 'نام پدر', value: p.fatherName ?? '—', editVal: p.fatherName || '' },
    { field: 'mobile', label: 'موبایل', value: p.mobile ?? '—', editVal: p.mobile || '', ltr: true, numeric: true },
    { field: 'phone', label: 'تلفن', value: p.phone ?? '—', editVal: p.phone || '', ltr: true, numeric: true },
    { field: 'email', label: 'ایمیل', value: p.email ?? '—', editVal: p.email || '', ltr: true },
    { field: 'birthDate', label: 'تاریخ تولد', value: p.birthDate ? toJalali(p.birthDate) : '—', editVal: p.birthDate || '', isDate: true },
    { 
      field: 'gender', 
      label: 'جنسیت', 
      value: p.gender ? (genderLabels[p.gender] ?? p.gender) : '—', 
      editVal: p.gender || '',
      isSelect: true,
      selectOptions: [
        { value: 'MALE', label: 'مرد' },
        { value: 'FEMALE', label: 'زن' }
      ]
    },
  ];

  return (
    <Card className="min-w-full">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>اطلاعات شخصی</CardTitle>
          <Badge variant={personnelStatusVariants[p.status] ?? 'secondary'} appearance="light" size="sm">
            {personnelStatusLabels[p.status] ?? p.status}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="kt-scrollable-x-auto pb-3 p-0">
        <Table className="align-middle text-sm text-muted-foreground">
          <TableBody>
            {rows.map(row => (
              <TableRow key={row.field}>
                <TableCell className="py-2.5 min-w-28 text-secondary-foreground font-normal">{row.label}</TableCell>
                {editing === row.field ? (
                  <>
                    <TableCell className="py-2.5 text-foreground font-normal min-w-48" colSpan={2}>
                      <InlineEdit field={row.field} current={row.editVal ?? ''} ltr={row.ltr} numeric={(row as { numeric?: boolean }).numeric} isDate={row.isDate} isSelect={row.isSelect} selectOptions={row.selectOptions} />
                    </TableCell>
                  </>
                ) : (
                  <>
                    <TableCell
                      className="py-2.5 text-foreground font-normal min-w-48"
                      dir={row.ltr ? 'ltr' : undefined}
                    >
                      <span className={row.value === '—' ? 'text-muted-foreground text-xs' : ''}>
                        {row.value}
                      </span>
                    </TableCell>
                    <TableCell className="py-2.5 text-end">
                      <InlineEdit field={row.field} current={row.editVal ?? ''} ltr={row.ltr} numeric={(row as { numeric?: boolean }).numeric} isDate={row.isDate} isSelect={row.isSelect} selectOptions={row.selectOptions} />
                    </TableCell>
                  </>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>

      <AlertDialog open={!!confirmField} onOpenChange={(v) => { if (!v) setConfirmField(null); }}>
        <AlertDialogContent data-testid="identity-edit-warning-dialog">
          <AlertDialogHeader>
            <AlertDialogTitle>{t('identity.editWarning.title')}</AlertDialogTitle>
            <AlertDialogDescription>{t('identity.editWarning.description')}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setConfirmField(null)}>لغو</AlertDialogCancel>
            <AlertDialogAction
              data-testid="identity-edit-warning-confirm"
              onClick={() => { setConfirmField(null); doSave(); }}
            >
              {t('identity.editWarning.confirm')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}
