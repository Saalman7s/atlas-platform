import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';

const genderLabel: Record<string, string> = { MALE: 'مرد', FEMALE: 'زن' };
const statusLabel: Record<string, string> = {
  ACTIVE: 'فعال', INACTIVE: 'غیرفعال', SUSPENDED: 'تعلیق', RETIRED: 'بازنشسته',
};
const statusVariant: Record<string, 'success' | 'secondary' | 'warning' | 'destructive'> = {
  ACTIVE: 'success', INACTIVE: 'secondary', SUSPENDED: 'warning', RETIRED: 'secondary',
};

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
}

function fmtDate(d: Date | null | undefined) {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('fa-IR');
}

export function AboutCard({ personnel: p }: Props) {
  const rows = [
    { label: 'وضعیت:', value: <Badge variant={statusVariant[p.status] ?? 'secondary'} appearance="light" size="sm">{statusLabel[p.status] ?? p.status}</Badge> },
    { label: 'جنسیت:', value: genderLabel[p.gender] ?? p.gender },
    { label: 'تاریخ تولد:', value: fmtDate(p.birthDate) },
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
