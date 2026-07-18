import { Card, CardContent, CardHeader, CardTitle } from '@atlas/ui';
import { Table, TableBody, TableCell, TableRow } from '@atlas/ui';
import { toJalali } from '@atlas/persian-date';
import { employmentTypeLabels, permanentTypeLabels, employmentStatusLabels } from '@/lib/constants/personnel';

interface Props {
  personnel: {
    position?: string | null;
    employmentType?: string | null;
    employmentDate?: Date | null;
    permanentType?: string | null;
    employmentStatus?: string | null;
    workCity?: string | null;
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
                  {employmentTypeLabels[personnel.employmentType] ?? personnel.employmentType}
                </TableCell>
              </TableRow>
            )}
            {personnel.permanentType && (
              <TableRow>
                <TableCell className="text-muted-foreground">وضعیت استخدام</TableCell>
                <TableCell className="text-end">
                  {permanentTypeLabels[personnel.permanentType] ?? personnel.permanentType}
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
                  {employmentStatusLabels[personnel.employmentStatus] ?? personnel.employmentStatus}
                </TableCell>
              </TableRow>
            )}
            {personnel.workCity && (
              <TableRow>
                <TableCell className="text-muted-foreground">شهر محل کار</TableCell>
                <TableCell className="text-end">{personnel.workCity}</TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
