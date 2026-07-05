'use client';

import { useState, useEffect } from 'react';
import { SquarePen } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Table, TableBody, TableCell, TableRow } from '@/components/ui/table';
import { JalaliDatePicker } from '@/components/ui/jalali-date-picker';
import { toJalali } from '@atlas/persian-date';
import { employmentTypeLabels, permanentTypeLabels, employmentStatusLabels } from '@/lib/constants/personnel';

// Source: apps/etebar/app/dashboard/personnel/_components/personnel-form.tsx (adapted for inline edit)

interface Props {
  personnel: {
    organizationalUnitId?: string | null; position?: string | null;
    employmentType: string; permanentType?: string | null; employmentDate?: string | null;
    employmentStatus: string; isCooperativeMember: boolean; workCity?: string | null;
    pxdCode?: string | null;
    monthlyLimit: unknown; currentDebt: unknown;
  };
  onSave: (field: string, value: string) => Promise<void>;
}

function fmt(n: unknown) {
  if (!n || Number(n) === 0) return '۰';
  return new Intl.NumberFormat('fa-IR').format(Number(n));
}

interface InlineEditProps {
  field: string;
  current: string;
  ltr?: boolean;
  isDate?: boolean;
  isSelect?: boolean;
  selectOptions?: { value: string; label: string }[];
  isBoolean?: boolean;
  disabled?: boolean;
  editing: string | null;
  value: string;
  setValue: (value: string) => void;
  loading: boolean;
  save: () => void;
  startEdit: (field: string, current: string | null | undefined) => void;
  setEditing: (field: string | null) => void;
  datePickerOpen: boolean;
  setDatePickerOpen: (open: boolean) => void;
  onSave: (field: string, value: string) => Promise<void>;
  setLoading: (loading: boolean) => void;
}

function InlineEdit({
  field,
  current,
  ltr,
  isDate,
  isSelect,
  selectOptions,
  isBoolean,
  disabled,
  editing,
  value,
  setValue,
  loading,
  save,
  startEdit,
  setEditing,
  datePickerOpen,
  setDatePickerOpen,
  onSave,
  setLoading,
}: InlineEditProps) {
  if (disabled) return null;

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
        <Input value={value} onChange={e => setValue(e.target.value)} className="h-8 text-sm w-44" dir={ltr ? 'ltr' : undefined} autoFocus />
      )}
      <Button size="sm" onClick={save} disabled={loading}>{loading ? '...' : 'ذخیره'}</Button>
      <Button size="sm" variant="ghost" onClick={() => setEditing(null)}>لغو</Button>
    </div>
  );

  if (isBoolean) {
    return (
      <Switch
        checked={current === 'true'}
        onCheckedChange={async (checked) => {
          setLoading(true);
          await onSave(field, checked ? 'true' : 'false');
          setLoading(false);
        }}
        disabled={loading}
      />
    );
  }

  return (
    <Button
      variant="ghost"
      size="sm"
      className="h-8 w-8 p-0"
      onClick={() => {
        startEdit(field, current || "");
        if (isDate) setDatePickerOpen(true);
      }}
    >
      <SquarePen size={16} className="text-blue-500" />
    </Button>
  );
}

export function EditWorkInfo({ personnel: p, onSave }: Props) {
  const [editing, setEditing] = useState<string | null>(null);
  const [value, setValue] = useState('');
  const [loading, setLoading] = useState(false);
  const [datePickerOpen, setDatePickerOpen] = useState(false);
  const [cities, setCities] = useState<string[]>([]);
  const [orgUnits, setOrgUnits] = useState<Array<{ id: string; code: string; title: string }>>([]);

  useEffect(() => {
    // بارگذاری شهرها
    fetch('/api/settings/cities')
      .then(r => r.json())
      .then(data => setCities(data.cities || []))
      .catch(console.error);

    // بارگذاری واحدهای سازمانی
    fetch('/api/organizational-units')
      .then(r => r.json())
      .then(data => {
        const units = (data.units || []).map((u: any) => ({
          id: u.id,
          code: u.code,
          title: u.title,
        }));
        setOrgUnits(units);
      })
      .catch(console.error);
  }, []);

  function startEdit(field: string, current: string | null | undefined) { setEditing(field); setValue(current || ""); }
  async function save() {
    if (!editing) return;
    setLoading(true); await onSave(editing, value);
    setLoading(false); setEditing(null);
    setDatePickerOpen(false);
  }

  const inlineEditProps = { editing, value, setValue, loading, save, startEdit, setEditing, datePickerOpen, setDatePickerOpen, onSave, setLoading };

  const empDate = p.employmentDate ? toJalali(p.employmentDate) : '—';
  const orgUnit = orgUnits.find(u => u.id === p.organizationalUnitId);

  return (
    <Card className="min-w-full">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>اطلاعات شغلی</CardTitle>
        </div>
      </CardHeader>
      <CardContent className="kt-scrollable-x-auto pb-3 p-0">
        <Table className="align-middle text-sm text-muted-foreground">
          <TableBody>
            <TableRow>
              <TableCell className="py-2.5 min-w-36 text-secondary-foreground font-normal">نوع استخدام</TableCell>
              {editing === 'employmentType' ? (
                <TableCell className="py-2.5 text-foreground font-normal min-w-48" colSpan={2}>
                  <InlineEdit 
                    field="employmentType" 
                    current={p.employmentType || ''} 
                    isSelect
                    selectOptions={[
                      { value: 'PERMANENT', label: 'رسمی' },
                      { value: 'CONTRACT', label: 'قراردادی' },
                      { value: 'THIRD_PARTY', label: 'ارکان ثالث' }
                    ]}
                  
                    {...inlineEditProps}
                  />
                </TableCell>
              ) : (
                <>
                  <TableCell className="py-2.5 text-foreground font-normal min-w-48">
                    {employmentTypeLabels[p.employmentType] ?? p.employmentType}
                  </TableCell>
                  <TableCell className="py-2.5 text-end">
                    <InlineEdit 
                      field="employmentType" 
                      current={p.employmentType || ''} 
                      isSelect
                      selectOptions={[
                        { value: 'PERMANENT', label: 'رسمی' },
                        { value: 'CONTRACT', label: 'قراردادی' },
                        { value: 'THIRD_PARTY', label: 'ارکان ثالث' }
                      ]}
                    
                    {...inlineEditProps}
                  />
                  </TableCell>
                </>
              )}
            </TableRow>
            {p.employmentType === 'PERMANENT' && (
              <TableRow>
                <TableCell className="py-2.5 text-secondary-foreground font-normal">نوع استخدام رسمی</TableCell>
                {editing === 'permanentType' ? (
                  <TableCell className="py-2.5 text-foreground font-normal" colSpan={2}>
                    <InlineEdit 
                      field="permanentType" 
                      current={p.permanentType || ''} 
                      isSelect
                      selectOptions={[
                        { value: 'OLD_HIRE', label: 'استخدام قدیم' },
                        { value: 'CLAUSE_VAV', label: 'بند واو' },
                        { value: 'CLAUSE_DAL', label: 'بند دال' }
                      ]}
                    
                    {...inlineEditProps}
                  />
                  </TableCell>
                ) : (
                  <>
                    <TableCell className="py-2.5 text-foreground font-normal">
                      <span className={!p.permanentType ? 'text-muted-foreground text-xs' : ''}>
                        {p.permanentType ? permanentTypeLabels[p.permanentType] : '—'}
                      </span>
                    </TableCell>
                    <TableCell className="py-2.5 text-end">
                      <InlineEdit 
                        field="permanentType" 
                        current={p.permanentType || ''} 
                        isSelect
                        selectOptions={[
                          { value: 'OLD_HIRE', label: 'استخدام قدیم' },
                          { value: 'CLAUSE_VAV', label: 'بند واو' },
                          { value: 'CLAUSE_DAL', label: 'بند دال' }
                        ]}
                      
                    {...inlineEditProps}
                  />
                    </TableCell>
                  </>
                )}
              </TableRow>
            )}
            <TableRow>
              <TableCell className="py-2.5 text-secondary-foreground font-normal">وضعیت اشتغال</TableCell>
              {editing === 'employmentStatus' ? (
                <TableCell className="py-2.5 text-foreground font-normal" colSpan={2}>
                  <InlineEdit 
                    field="employmentStatus" 
                    current={p.employmentStatus || ''} 
                    isSelect
                    selectOptions={[
                      { value: 'ACTIVE', label: 'شاغل' },
                      { value: 'RETIRED', label: 'بازنشسته' }
                    ]}
                  
                    {...inlineEditProps}
                  />
                </TableCell>
              ) : (
                <>
                  <TableCell className="py-2.5 text-foreground font-normal">
                    {employmentStatusLabels[p.employmentStatus] ?? p.employmentStatus}
                  </TableCell>
                  <TableCell className="py-2.5 text-end">
                    <InlineEdit 
                      field="employmentStatus" 
                      current={p.employmentStatus || ''} 
                      isSelect
                      selectOptions={[
                        { value: 'ACTIVE', label: 'شاغل' },
                        { value: 'RETIRED', label: 'بازنشسته' }
                      ]}
                    
                    {...inlineEditProps}
                  />
                  </TableCell>
                </>
              )}
            </TableRow>
            <TableRow>
              <TableCell className="py-2.5 text-secondary-foreground font-normal">عضو تعاونی</TableCell>
              <TableCell className="py-2.5 text-foreground font-normal">{p.isCooperativeMember ? 'بله' : 'خیر'}</TableCell>
              <TableCell className="py-2.5 text-end">
                <InlineEdit 
                  field="isCooperativeMember" 
                  current={String(p.isCooperativeMember)} 
                  isBoolean
                
                    {...inlineEditProps}
                  />
              </TableCell>
            </TableRow>
            <TableRow>
              <TableCell className="py-2.5 text-secondary-foreground font-normal">واحد سازمانی</TableCell>
              {editing === 'organizationalUnitId' ? (
                <TableCell className="py-2.5 text-foreground font-normal" colSpan={2}>
                  <InlineEdit 
                    field="organizationalUnitId" 
                    current={p.organizationalUnitId || ''} 
                    isSelect
                    selectOptions={orgUnits.map(u => ({ value: u.id, label: `${u.code} - ${u.title}` }))}
                  
                    {...inlineEditProps}
                  />
                </TableCell>
              ) : (
                <>
                  <TableCell className="py-2.5 text-foreground font-normal">
                    <span className={!orgUnit ? 'text-muted-foreground text-xs' : ''}>
                      {orgUnit ? `${orgUnit.code} - ${orgUnit.title}` : '—'}
                    </span>
                  </TableCell>
                  <TableCell className="py-2.5 text-end">
                    <InlineEdit 
                      field="organizationalUnitId" 
                      current={p.organizationalUnitId || ''} 
                      isSelect
                      selectOptions={orgUnits.map(u => ({ value: u.id, label: `${u.code} - ${u.title}` }))}
                    
                    {...inlineEditProps}
                  />
                  </TableCell>
                </>
              )}
            </TableRow>
            <TableRow>
              <TableCell className="py-2.5 text-secondary-foreground font-normal">پست سازمانی</TableCell>
              {editing === 'position' ? (
                <TableCell className="py-2.5 text-foreground font-normal" colSpan={2}>
                  <InlineEdit field="position" current={p.position || ''} 
                    {...inlineEditProps}
                  />
                </TableCell>
              ) : (
                <>
                  <TableCell className="py-2.5 text-foreground font-normal">
                    <span className={!p.position ? 'text-muted-foreground text-xs' : ''}>
                      {p.position || '—'}
                    </span>
                  </TableCell>
                  <TableCell className="py-2.5 text-end"><InlineEdit field="position" current={p.position || ''} 
                    {...inlineEditProps}
                  /></TableCell>
                </>
              )}
            </TableRow>
            <TableRow>
              <TableCell className="py-2.5 text-secondary-foreground font-normal">شهر محل کار</TableCell>
              {editing === 'workCity' ? (
                <TableCell className="py-2.5 text-foreground font-normal" colSpan={2}>
                  <InlineEdit 
                    field="workCity" 
                    current={p.workCity || ''} 
                    isSelect
                    selectOptions={cities.map(c => ({ value: c, label: c }))}
                  
                    {...inlineEditProps}
                  />
                </TableCell>
              ) : (
                <>
                  <TableCell className="py-2.5 text-foreground font-normal">
                    <span className={!p.workCity ? 'text-muted-foreground text-xs' : ''}>
                      {p.workCity || '—'}
                    </span>
                  </TableCell>
                  <TableCell className="py-2.5 text-end">
                    <InlineEdit 
                      field="workCity" 
                      current={p.workCity || ''} 
                      isSelect
                      selectOptions={cities.map(c => ({ value: c, label: c }))}
                    
                    {...inlineEditProps}
                  />
                  </TableCell>
                </>
              )}
            </TableRow>
            <TableRow>
              <TableCell className="py-2.5 text-secondary-foreground font-normal">کد PXD (امور مالی)</TableCell>
              {editing === 'pxdCode' ? (
                <TableCell className="py-2.5 text-foreground font-normal" colSpan={2}>
                  <InlineEdit field="pxdCode" current={p.pxdCode || ''} 
                    {...inlineEditProps}
                  />
                </TableCell>
              ) : (
                <>
                  <TableCell className="py-2.5 text-foreground font-normal">
                    <span className={!p.pxdCode ? 'text-muted-foreground text-xs' : ''}>
                      {p.pxdCode || '—'}
                    </span>
                  </TableCell>
                  <TableCell className="py-2.5 text-end">
                    <InlineEdit 
                      field="pxdCode" 
                      current={p.pxdCode || ''} 
                    
                    {...inlineEditProps}
                  />
                  </TableCell>
                </>
              )}
            </TableRow>
            <TableRow>
              <TableCell className="py-2.5 text-secondary-foreground font-normal">تاریخ استخدام</TableCell>
              {editing === 'employmentDate' ? (
                <TableCell className="py-2.5 text-foreground font-normal" colSpan={2}>
                  <InlineEdit field="employmentDate" current={p.employmentDate || ''} isDate 
                    {...inlineEditProps}
                  />
                </TableCell>
              ) : (
                <>
                  <TableCell className="py-2.5 text-foreground font-normal">
                    <span className={empDate === '—' ? 'text-muted-foreground text-xs' : ''}>
                      {empDate}
                    </span>
                  </TableCell>
                  <TableCell className="py-2.5 text-end"><InlineEdit field="employmentDate" current={p.employmentDate || ''} isDate 
                    {...inlineEditProps}
                  /></TableCell>
                </>
              )}
            </TableRow>
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
