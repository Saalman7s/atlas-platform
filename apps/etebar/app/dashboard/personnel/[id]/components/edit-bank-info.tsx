'use client';

import { useState } from 'react';
import { SquarePen } from 'lucide-react';
import { Button } from '@atlas/ui';
import { latinDigitsValue } from '@/lib/input-normalizers';
import { Card, CardContent, CardHeader, CardTitle } from '@atlas/ui';
import { Input } from '@atlas/ui';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@atlas/ui';
import { Table, TableBody, TableCell, TableRow } from '@atlas/ui';
import { iranBanks } from '@/lib/constants/personnel';

// Source: apps/etebar/app/dashboard/personnel/_components/personnel-form.tsx (adapted for inline edit)

interface Props {
  personnel: {
    bankName?: string | null; bankAccount?: string | null;
    shebaNumber?: string | null; cardNumber?: string | null;
  };
  onSave: (field: string, value: string) => Promise<void>;
}

interface InlineEditProps {
  field: string;
  current: string;
  isSelect?: boolean;
  selectOptions?: { value: string; label: string }[];
  /** وقتی true است، ارقام فارسی/عربی هنگام تایپ به لاتین تبدیل می‌شوند (ETB-M15-07) */
  numeric?: boolean;
  editing: string | null;
  value: string;
  setValue: (value: string) => void;
  loading: boolean;
  save: () => void;
  startEdit: (field: string, current: string | null | undefined) => void;
  setEditing: (field: string | null) => void;
}

function InlineEdit({
  field,
  current,
  isSelect,
  selectOptions,
  numeric,
  editing,
  value,
  setValue,
  loading,
  save,
  startEdit,
  setEditing,
}: InlineEditProps) {
  if (editing === field) return (
    <div className="flex items-center gap-1.5">
      {isSelect && selectOptions ? (
        <Select value={value} onValueChange={setValue}>
          <SelectTrigger className="h-8 text-sm w-44">
            <SelectValue placeholder="انتخاب بانک" />
          </SelectTrigger>
          <SelectContent className="max-h-60">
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
          dir="ltr"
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
      onClick={() => startEdit(field, current || "")}
    >
      <SquarePen size={16} className="text-blue-500" />
    </Button>
  );
}

export function EditBankInfo({ personnel: p, onSave }: Props) {
  const [editing, setEditing] = useState<string | null>(null);
  const [value, setValue] = useState('');
  const [loading, setLoading] = useState(false);

  function startEdit(field: string, current: string | null | undefined) { setEditing(field); setValue(current || ""); }
  async function save() {
    if (!editing) return;
    setLoading(true); await onSave(editing, value);
    setLoading(false); setEditing(null);
  }

  const inlineEditProps = { editing, value, setValue, loading, save, startEdit, setEditing };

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
              {editing === 'bankName' ? (
                <TableCell className="py-2.5 text-foreground font-normal min-w-48" colSpan={2}>
                  <InlineEdit
                    field="bankName"
                    current={p.bankName || ''}
                    isSelect
                    selectOptions={iranBanks.map(b => ({ value: b, label: b }))}
                    {...inlineEditProps}
                  />
                </TableCell>
              ) : (
                <>
                  <TableCell className="py-2.5 text-foreground font-normal min-w-48">
                    <span className={!p.bankName ? 'text-muted-foreground text-xs' : ''}>
                      {p.bankName || '—'}
                    </span>
                  </TableCell>
                  <TableCell className="py-2.5 text-end">
                    <InlineEdit
                      field="bankName"
                      current={p.bankName || ''}
                      isSelect
                      selectOptions={iranBanks.map(b => ({ value: b, label: b }))}
                      {...inlineEditProps}
                    />
                  </TableCell>
                </>
              )}
            </TableRow>
            <TableRow>
              <TableCell className="py-2.5 text-secondary-foreground font-normal">شماره حساب</TableCell>
              {editing === 'bankAccount' ? (
                <TableCell className="py-2.5 text-foreground font-normal" colSpan={2}>
                  <InlineEdit field="bankAccount" current={p.bankAccount || ''} {...inlineEditProps} numeric />
                </TableCell>
              ) : (
                <>
                  <TableCell className="py-2.5 text-foreground font-normal" dir="ltr">
                    <span className={!p.bankAccount ? 'text-muted-foreground text-xs' : ''}>
                      {p.bankAccount || '—'}
                    </span>
                  </TableCell>
                  <TableCell className="py-2.5 text-end"><InlineEdit field="bankAccount" current={p.bankAccount || ''} {...inlineEditProps} numeric /></TableCell>
                </>
              )}
            </TableRow>
            <TableRow>
              <TableCell className="py-2.5 text-secondary-foreground font-normal">شماره شبا</TableCell>
              {editing === 'shebaNumber' ? (
                <TableCell className="py-2.5 text-foreground font-normal" colSpan={2}>
                  <InlineEdit field="shebaNumber" current={p.shebaNumber || ''} {...inlineEditProps} numeric />
                </TableCell>
              ) : (
                <>
                  <TableCell className="py-2.5 text-foreground font-normal" dir="ltr">
                    <span className={!p.shebaNumber ? 'text-muted-foreground text-xs' : ''}>
                      {p.shebaNumber || '—'}
                    </span>
                  </TableCell>
                  <TableCell className="py-2.5 text-end"><InlineEdit field="shebaNumber" current={p.shebaNumber || ''} {...inlineEditProps} numeric /></TableCell>
                </>
              )}
            </TableRow>
            <TableRow>
              <TableCell className="py-2.5 text-secondary-foreground font-normal">شماره کارت</TableCell>
              {editing === 'cardNumber' ? (
                <TableCell className="py-2.5 text-foreground font-normal" colSpan={2}>
                  <InlineEdit field="cardNumber" current={p.cardNumber || ''} {...inlineEditProps} numeric />
                </TableCell>
              ) : (
                <>
                  <TableCell className="py-2.5 text-foreground font-normal" dir="ltr">
                    <span className={!p.cardNumber ? 'text-muted-foreground text-xs' : ''}>
                      {p.cardNumber || '—'}
                    </span>
                  </TableCell>
                  <TableCell className="py-2.5 text-end"><InlineEdit field="cardNumber" current={p.cardNumber || ''} {...inlineEditProps} numeric /></TableCell>
                </>
              )}
            </TableRow>
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
