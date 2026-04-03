import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Progress } from '@/components/ui/progress';

const creditStatusLabel: Record<string, string> = {
  PENDING: 'در انتظار', FINANCIAL_REVIEW: 'بررسی مالی',
  APPROVED: 'تأیید', REJECTED: 'رد شده', CANCELLED: 'لغو',
};
const creditStatusVariant: Record<string, 'warning' | 'info' | 'success' | 'destructive' | 'secondary'> = {
  PENDING: 'warning', FINANCIAL_REVIEW: 'info',
  APPROVED: 'success', REJECTED: 'destructive', CANCELLED: 'secondary',
};

function fmt(n: unknown) {
  if (!n) return '۰';
  return new Intl.NumberFormat('fa-IR').format(Number(n));
}

interface CreditRow {
  id: string;
  status: string;
  monthlyLimit: unknown;
  supplier: { name: string };
  createdAt: Date;
}

interface Props {
  credits: CreditRow[];
  personnelId: string;
}

export function CreditTableCard({ credits, personnelId }: Props) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>درخواست‌های اعتبار</CardTitle>
      </CardHeader>
      <CardContent className="kt-scrollable-x-auto p-0">
        {credits.length === 0 ? (
          <p className="text-sm text-secondary-foreground p-5 text-center">درخواستی ثبت نشده</p>
        ) : (
          <Table>
            <TableHeader className="bg-muted">
              <TableRow>
                <TableHead className="min-w-40 font-normal! text-secondary-foreground! h-10">فروشگاه</TableHead>
                <TableHead className="min-w-36 font-normal! text-secondary-foreground! h-10">سقف ماهانه (ریال)</TableHead>
                <TableHead className="min-w-28 font-normal! text-secondary-foreground! h-10">تاریخ</TableHead>
                <TableHead className="min-w-24 font-normal! text-secondary-foreground! h-10">وضعیت</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {credits.map((cr) => (
                <TableRow key={cr.id}>
                  <TableCell className="text-sm font-medium text-mono py-2">{cr.supplier.name}</TableCell>
                  <TableCell className="text-sm text-secondary-foreground py-2">{fmt(cr.monthlyLimit)}</TableCell>
                  <TableCell className="text-sm text-secondary-foreground py-2">
                    {new Date(cr.createdAt).toLocaleDateString('fa-IR')}
                  </TableCell>
                  <TableCell className="py-2">
                    <Badge variant={creditStatusVariant[cr.status] ?? 'secondary'} appearance="light" size="sm">
                      {creditStatusLabel[cr.status] ?? cr.status}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
      <CardFooter className="justify-center">
        <Button mode="link" underlined="dashed" asChild>
          <Link href={`/dashboard/credits?personnelId=${personnelId}`}>مشاهده همه</Link>
        </Button>
      </CardFooter>
    </Card>
  );
}
