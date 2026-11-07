'use client';

import { useState } from 'react';
import { SquarePen } from 'lucide-react';
import { Button } from '@atlas/ui';
import { latinDigitsValue } from '@/lib/input-normalizers';
import { Card, CardContent, CardHeader, CardTitle } from '@atlas/ui';
import { Input } from '@atlas/ui';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@atlas/ui';
import { Table, TableBody, TableCell, TableRow } from '@atlas/ui';
import { iranProvinces } from '@/lib/constants/personnel';

interface InlineEditProps {
  field: string;
  current: string | null | undefined;
  ltr?: boolean;
  /** وقتی true است، ارقام فارسی/عربی هنگام تایپ به لاتین تبدیل می‌شوند (ETB-M15-07) */
  numeric?: boolean;
  isSelect?: boolean;
  selectOptions?: { value: string; label: string }[];
  isTextarea?: boolean;
  editing: string | null;
  value: string;
  setValue: (v: string) => void;
  loading: boolean;
  onSave: () => void;
  onCancel: () => void;
  onStartEdit: (field: string, current: string | null | undefined) => void;
}

function InlineEdit({
  field,
  current,
  ltr,
  numeric,
  isSelect,
  selectOptions,
  isTextarea,
  editing,
  value,
  setValue,
  loading,
  onSave,
  onCancel,
  onStartEdit,
}: InlineEditProps) {
  if (editing === field) return (
    <div className="flex items-center gap-1.5">
      {isSelect && selectOptions ? (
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
      ) : isTextarea ? (
        <textarea
          value={value}
          onChange={e => setValue(e.target.value)}
          dir="rtl"
          className="text-sm w-full min-h-20 rounded-md border border-input bg-background px-3 py-2 resize-none focus:outline-none focus:ring-2 focus:ring-ring"
          autoFocus
        />
      ) : (
        <Input
          value={value}
          onChange={e => setValue(numeric ? latinDigitsValue(e.target.value) : e.target.value)}
          className="h-8 text-sm w-44"
          dir={ltr ? 'ltr' : 'rtl'}
          inputMode={numeric ? 'numeric' : undefined}
          autoFocus
        />
      )}
      <Button size="sm" onClick={onSave} disabled={loading}>{loading ? '...' : 'ذخیره'}</Button>
      <Button size="sm" variant="ghost" onClick={onCancel}>لغو</Button>
    </div>
  );

  return (
    <Button
      variant="ghost"
      size="sm"
      className="h-8 w-8 p-0"
      onClick={() => onStartEdit(field, current)}
    >
      <SquarePen size={16} className="text-blue-500" />
    </Button>
  );
}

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

  function startEdit(field: string, current: string | null | undefined) {
    setEditing(field);
    setValue(current || '');
  }

  async function save() {
    if (!editing) return;
    setLoading(true);
    await onSave(editing, value);
    setLoading(false);
    setEditing(null);
  }

  const sharedProps = {
    editing,
    value,
    setValue,
    loading,
    onSave: save,
    onCancel: () => setEditing(null),
    onStartEdit: startEdit,
  };

  return (
    <Card className="min-w-full">
      <CardHeader>
        <CardTitle>اطلاعات تماس و آدرس</CardTitle>
      </CardHeader>
      <CardContent className="kt-scrollable-x-auto pb-3 p-0">
        <Table className="align-middle text-sm text-muted-foreground">
          <TableBody>
            <TableRow>
              <TableCell className="py-2.5 text-secondary-foreground font-normal">استان</TableCell>
              {editing === 'province' ? (
                <TableCell className="py-2.5 text-foreground font-normal" colSpan={2}>
                  <InlineEdit
                    field="province"
                    current={p.province || ''}
                    isSelect
                    selectOptions={iranProvinces.map(pr => ({ value: pr, label: pr }))}
                    {...sharedProps}
                  />
                </TableCell>
              ) : (
                <>
                  <TableCell className="py-2.5 text-foreground font-normal">
                    <span className={!p.province ? 'text-muted-foreground text-xs' : ''}>
                      {p.province || '—'}
                    </span>
                  </TableCell>
                  <TableCell className="py-2.5 text-end">
                    <InlineEdit
                      field="province"
                      current={p.province || ''}
                      isSelect
                      selectOptions={iranProvinces.map(pr => ({ value: pr, label: pr }))}
                      {...sharedProps}
                    />
                  </TableCell>
                </>
              )}
            </TableRow>
            <TableRow>
              <TableCell className="py-2.5 text-secondary-foreground font-normal">شهر</TableCell>
              {editing === 'city' ? (
                <TableCell className="py-2.5 text-foreground font-normal" colSpan={2}>
                  <InlineEdit field="city" current={p.city || ''} {...sharedProps} />
                </TableCell>
              ) : (
                <>
                  <TableCell className="py-2.5 text-foreground font-normal">
                    <span className={!p.city ? 'text-muted-foreground text-xs' : ''}>
                      {p.city || '—'}
                    </span>
                  </TableCell>
                  <TableCell className="py-2.5 text-end">
                    <InlineEdit field="city" current={p.city || ''} {...sharedProps} />
                  </TableCell>
                </>
              )}
            </TableRow>
            <TableRow>
              <TableCell className="py-2.5 text-secondary-foreground font-normal">کد پستی</TableCell>
              {editing === 'postalCode' ? (
                <TableCell className="py-2.5 text-foreground font-normal" colSpan={2}>
                  <InlineEdit field="postalCode" current={p.postalCode || ''} ltr numeric {...sharedProps} />
                </TableCell>
              ) : (
                <>
                  <TableCell className="py-2.5 text-foreground font-normal" dir="ltr">
                    <span className={!p.postalCode ? 'text-muted-foreground text-xs' : ''}>
                      {p.postalCode || '—'}
                    </span>
                  </TableCell>
                  <TableCell className="py-2.5 text-end">
                    <InlineEdit field="postalCode" current={p.postalCode || ''} ltr numeric {...sharedProps} />
                  </TableCell>
                </>
              )}
            </TableRow>
            <TableRow>
              <TableCell className="py-3 text-secondary-foreground font-normal">آدرس</TableCell>
              {editing === 'address' ? (
                <TableCell className="py-3 text-foreground font-normal" colSpan={2}>
                  <InlineEdit field="address" current={p.address || ''} isTextarea {...sharedProps} />
                </TableCell>
              ) : (
                <>
                  <TableCell className="py-3 text-foreground font-normal">
                    <span className={!p.address ? 'text-muted-foreground text-xs' : ''}>
                      {p.address || '—'}
                    </span>
                  </TableCell>
                  <TableCell className="py-3 text-end">
                    <InlineEdit field="address" current={p.address || ''} isTextarea {...sharedProps} />
                  </TableCell>
                </>
              )}
            </TableRow>
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}