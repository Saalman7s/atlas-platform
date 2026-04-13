import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { toJalali } from '@atlas/persian-date';

const genderLabel: Record<string, string> = { MALE: 'مرد', FEMALE: 'زن' };
const statusLabel: Record<string, string> = {
  ACTIVE: 'فعال', INACTIVE: 'غیرفعال', SUSPENDED: 'تعلیق', RETIRED: 'بازنشسته',
};
const statusVariant: Record<string, 'success' | 'secondary' | 'warning' | 'destructive'> = {
  ACTIVE: 'success', INACTIVE: 'secondary', SUSPENDED: 'warning', RETIRED: 'secondary',
};
const creditStatusLabel: Record<string, { label: string; variant: 'success' | 'warning' | 'info' | 'destructive' | 'secondary' }> = {
  APPROVED:         { label: 'فعال',        variant: 'success' },
  PENDING:          { label: 'در انتظار',    variant: 'warning' },
  FINANCIAL_REVIEW: { label: 'بررسی مالی',  variant: 'info' },
  REJECTED:         { label: 'رد شده',       variant: 'destructive' },
  CANCELLED:        { label: 'لغو شده',      variant: 'secondary' },
}

interface Props {
  personnel: {
    gender: string;
    birthDate?: Date | null;
    mobile: string;
    phone?: string | null;
    email?: string | null;
    city?: string | null;
    province?: string | null;
    postalCode?: string | null;
    address?: string | null;
    status: string;
  };
  monthlyLimit?: number | null;
  creditApprovedAt?: Date | null;
  creditStatus?: string | null;
}

function fmtDate(d: Date | null | undefined) {
  if (!d) return '—';
  try { return toJalali(new Date(d)) } catch { return '—' }
}

function fmtCurrency(n: number | null | undefined) {
  if (!n) return null;
  return new Intl.NumberFormat('fa-IR').format(n) + ' ریال';
}

export function AboutCard({ personnel: p, monthlyLimit, creditApprovedAt, creditStatus }: Props) {
  const creditInfo = creditStatus ? creditStatusLabel[creditStatus] : null
  const rows = [
    { label: 'وضعیت استخدام:', value: <Badge variant={statusVariant[p.status] ?? 'secondary'} appearance="light" size="sm">{statusLabel[p.status] ?? p.status}</Badge> },
    {
      label: 'وضعیت اعتبار:',
      value: creditInfo
        ? <Badge variant={creditInfo.variant} appearance="light" size="sm">{creditInfo.label}</Badge>
        : <Badge variant="secondary" appearance="light" size="sm">بدون پرونده</Badge>,
    },
    { label: 'جنسیت:', value: genderLabel[p.gender] ?? p.gender },
    { label: 'تاریخ تولد:', value: fmtDate(p.birthDate) },
    ...(monthlyLimit != null ? [{
      label: 'اعتبار ماهانه:',
      value: (
        <span className="font-semibold text-success">
          {fmtCurrency(monthlyLimit)}
          {creditApprovedAt && (
            <span className="ms-2 text-xs font-normal text-muted-foreground">
              (تأیید: {fmtDate(creditApprovedAt)})
            </span>
          )}
        </span>
      ),
    }] : [{ label: 'اعتبار ماهانه:', value: <span className="text-muted-foreground text-xs">پرونده اعتباری ندارد</span> }]),
    { label: 'موبایل:', value: <span dir="ltr">{p.mobile}</span> },
    ...(p.phone ? [{ label: 'تلفن:', value: <span dir="ltr">{p.phone}</span> }] : []),
    ...(p.email ? [{ label: 'ایمیل:', value: <span dir="ltr">{p.email}</span> }] : []),
    ...(p.city || p.province ? [{ label: 'شهر / استان:', value: [p.city, p.province].filter(Boolean).join('، ') }] : []),
    ...(p.postalCode ? [{ label: 'کد پستی:', value: <span dir="ltr">{p.postalCode}</span> }] : []),
    ...(p.address ? [{ label: 'آدرس:', value: p.address }] : []),
  ];

  return (
    <Card>
      <CardHeader className="ps-8">
        <CardTitle>درباره</CardTitle>
      </CardHeader>
      <CardContent>
        <Table>
          <TableBody>
            {rows.map((row, i) => (
              <TableRow key={i} className="border-0">
                <TableCell className="text-sm text-secondary-foreground py-2 min-w-28">{row.label}</TableCell>
                <TableCell className="text-sm text-mono py-2">{row.value}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
