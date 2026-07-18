import { Card, CardContent, CardHeader, CardTitle } from '@atlas/ui';
import { Table, TableBody, TableCell, TableRow } from '@atlas/ui';
import { Badge } from '@atlas/ui';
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
};

interface Props {
  personnel: {
    fatherName?: string | null;
    birthPlace?: string | null;
    idBookletNumber?: string | null;
    emergencyPhone?: string | null;
    membershipNumber?: string | null;
    serialNumber?: string | null;
    idBookletImageUrl?: string | null;
    nationalCardImageUrl?: string | null;
    gender?: string | null;
    birthDate?: Date | null;
    mobile: string;
    phone?: string | null;
    email?: string | null;
    city?: string | null;
    province?: string | null;
    postalCode?: string | null;
    address?: string | null;
    status: string;
    monthlyLimit: string;
    currentDebt: string;
    creditStatus: string | null;
  };
}

export function AboutCard({ personnel }: Props) {
  const creditInfo = personnel.creditStatus ? creditStatusLabel[personnel.creditStatus] : null;

  return (
    <Card>
      <CardHeader>
        <CardTitle>اطلاعات عمومی</CardTitle>
      </CardHeader>
      <CardContent>
        <Table>
          <TableBody>
            <TableRow>
              <TableCell className="text-muted-foreground">وضعیت</TableCell>
              <TableCell className="text-end">
                <Badge variant={statusVariant[personnel.status] ?? 'secondary'}>
                  {statusLabel[personnel.status] ?? personnel.status}
                </Badge>
              </TableCell>
            </TableRow>
            {personnel.creditStatus && (
              <TableRow>
                <TableCell className="text-muted-foreground">وضعیت اعتبار</TableCell>
                <TableCell className="text-end">
                  <Badge variant={creditInfo?.variant ?? 'secondary'}>
                    {creditInfo?.label ?? personnel.creditStatus}
                  </Badge>
                </TableCell>
              </TableRow>
            )}
            <TableRow>
              <TableCell className="text-muted-foreground">سقف ماهانه</TableCell>
              <TableCell className="text-end font-medium">
                {Number(personnel.monthlyLimit).toLocaleString('fa-IR')} ریال
              </TableCell>
            </TableRow>
            <TableRow>
              <TableCell className="text-muted-foreground">بدهی فعلی</TableCell>
              <TableCell className="text-end font-medium text-destructive">
                {Number(personnel.currentDebt).toLocaleString('fa-IR')} ریال
              </TableCell>
            </TableRow>
            {personnel.gender && (
              <TableRow>
                <TableCell className="text-muted-foreground">جنسیت</TableCell>
                <TableCell className="text-end">{genderLabel[personnel.gender] ?? personnel.gender}</TableCell>
              </TableRow>
            )}
            {personnel.fatherName && (
              <TableRow>
                <TableCell className="text-muted-foreground">نام پدر</TableCell>
                <TableCell className="text-end">{personnel.fatherName}</TableCell>
              </TableRow>
            )}
            {personnel.birthDate && (
              <TableRow>
                <TableCell className="text-muted-foreground">تاریخ تولد</TableCell>
                <TableCell className="text-end">{toJalali(personnel.birthDate)}</TableCell>
              </TableRow>
            )}
            {personnel.birthPlace && (
              <TableRow>
                <TableCell className="text-muted-foreground">محل تولد</TableCell>
                <TableCell className="text-end">{personnel.birthPlace}</TableCell>
              </TableRow>
            )}
            {personnel.idBookletNumber && (
              <TableRow>
                <TableCell className="text-muted-foreground">شماره شناسنامه</TableCell>
                <TableCell className="text-end" dir="ltr">{personnel.idBookletNumber}</TableCell>
              </TableRow>
            )}
            <TableRow>
              <TableCell className="text-muted-foreground">موبایل</TableCell>
              <TableCell className="text-end" dir="ltr">{personnel.mobile}</TableCell>
            </TableRow>
            {personnel.phone && (
              <TableRow>
                <TableCell className="text-muted-foreground">تلفن</TableCell>
                <TableCell className="text-end" dir="ltr">{personnel.phone}</TableCell>
              </TableRow>
            )}
            {personnel.emergencyPhone && (
              <TableRow>
                <TableCell className="text-muted-foreground">تلفن ضروری</TableCell>
                <TableCell className="text-end" dir="ltr">{personnel.emergencyPhone}</TableCell>
              </TableRow>
            )}
            {personnel.email && (
              <TableRow>
                <TableCell className="text-muted-foreground">ایمیل</TableCell>
                <TableCell className="text-end" dir="ltr">{personnel.email}</TableCell>
              </TableRow>
            )}
            {(personnel.city || personnel.province) && (
              <TableRow>
                <TableCell className="text-muted-foreground">شهر</TableCell>
                <TableCell className="text-end">
                  {[personnel.city, personnel.province].filter(Boolean).join('، ')}
                </TableCell>
              </TableRow>
            )}
            {personnel.postalCode && (
              <TableRow>
                <TableCell className="text-muted-foreground">کد پستی</TableCell>
                <TableCell className="text-end" dir="ltr">{personnel.postalCode}</TableCell>
              </TableRow>
            )}
            {personnel.address && (
              <TableRow>
                <TableCell className="text-muted-foreground">آدرس</TableCell>
                <TableCell className="text-end">{personnel.address}</TableCell>
              </TableRow>
            )}
            {personnel.membershipNumber && (
              <TableRow>
                <TableCell className="text-muted-foreground">شماره عضویت تعاونی</TableCell>
                <TableCell className="text-end" dir="ltr">{personnel.membershipNumber}</TableCell>
              </TableRow>
            )}
            {personnel.serialNumber && (
              <TableRow>
                <TableCell className="text-muted-foreground">شماره مسلسل</TableCell>
                <TableCell className="text-end" dir="ltr">{personnel.serialNumber}</TableCell>
              </TableRow>
            )}
            {(personnel.idBookletImageUrl || personnel.nationalCardImageUrl) && (
              <TableRow>
                <TableCell className="text-muted-foreground">مدارک</TableCell>
                <TableCell className="text-end">
                  <div className="flex items-center justify-end gap-3 flex-wrap">
                    {personnel.idBookletImageUrl && (
                      <a
                        href={personnel.idBookletImageUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-primary hover:underline"
                      >
                        تصویر شناسنامه
                      </a>
                    )}
                    {personnel.nationalCardImageUrl && (
                      <a
                        href={personnel.nationalCardImageUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-primary hover:underline"
                      >
                        تصویر کارت ملی
                      </a>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
