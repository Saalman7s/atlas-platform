import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableRow } from '@/components/ui/table';
import { toJalali } from '@atlas/persian-date';

const employmentTypeLabel: Record<string, string> = {
  FULL_TIME: 'تمام وقت',
  PART_TIME: 'پاره وقت',
  CONTRACT: 'قراردادی',
  TEMPORARY: 'موقت',
  PERMANENT: 'رسمی',
  CLAUSE_VAV: 'بند و',
  CLAUSE_HE: 'بند ه',
  CLAUSE_ALEF: 'بند الف',
  CLAUSE_B: 'بند ب',
};

const permanentTypeLabel: Record<string, string> = {
  PERMANENT: 'رسمی',
  CONTRACTUAL: 'پیمانی',
  TEMPORARY: 'موقت',
  CLAUSE_VAV: 'بند و',
  CLAUSE_HE: 'بند ه',
  CLAUSE_ALEF: 'بند الف',
  CLAUSE_B: 'بند ب',
};

const employmentStatusLabel: Record<string, string> = {
  ACTIVE: 'فعال',
  INACTIVE: 'غیرفعال',
  SUSPENDED: 'تعلیق',
  RETIRED: 'بازنشسته',
};

interface Props {
  personnel: {
    position?: string | null;
    employmentType?: string | null;
    employmentDate?: Date | null;
    permanentType?: string | null;
    employmentStatus?: string | null;
    workCity?: string | null;
    isCooperativeMember?: boolean;
  };
}

export function WorkExperienceCard({ personnel }: Props) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>اطلاعات شغلی</CardTitle>
      </CardHeader>
      <CardContent>
        <Table>
          <TableBody>
            {personnel.position && (
              <TableRow>
                <TableCell className="text-muted-foreground">سمت</TableCell>
                <TableCell className="text-end">{personnel.position}</TableCell>
              </TableRow>
            )}
            {personnel.employmentType && (
              <TableRow>
                <TableCell className="text-muted-foreground">نوع استخدام</TableCell>
                <TableCell className="text-end">
                  {employmentTypeLabel[personnel.employmentType] ?? personnel.employmentType}
                </TableCell>
              </TableRow>
            )}
            {personnel.permanentType && (
              <TableRow>
                <TableCell className="text-muted-foreground">وضعیت استخدام</TableCell>
                <TableCell className="text-end">
                  {permanentTypeLabel[personnel.permanentType] ?? personnel.permanentType}
                </TableCell>
              </TableRow>
            )}
            {personnel.employmentDate && (
              <TableRow>
                <TableCell className="text-muted-foreground">تاریخ استخدام</TableCell>
                <TableCell className="text-end">{toJalali(personnel.employmentDate)}</TableCell>
              </TableRow>
            )}
            {personnel.employmentStatus && (
              <TableRow>
                <TableCell className="text-muted-foreground">وضعیت اشتغال</TableCell>
                <TableCell className="text-end">
                  {employmentStatusLabel[personnel.employmentStatus] ?? personnel.employmentStatus}
                </TableCell>
              </TableRow>
            )}
            {personnel.workCity && (
              <TableRow>
                <TableCell className="text-muted-foreground">شهر محل کار</TableCell>
                <TableCell className="text-end">{personnel.workCity}</TableCell>
              </TableRow>
            )}
            <TableRow>
              <TableCell className="text-muted-foreground">عضو تعاونی</TableCell>
              <TableCell className="text-end">{personnel.isCooperativeMember ? 'بله' : 'خیر'}</TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
