import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableRow } from '@/components/ui/table';

interface Props {
  personnel: {
    bankName?: string | null;
    bankAccount?: string | null;
    cardNumber?: string | null;
    shebaNumber?: string | null;
  };
}

function maskAccount(s: string | null | undefined) {
  if (!s) return '—';
  if (s.length <= 8) return s;
  return s.slice(0, 4) + '****' + s.slice(-4);
}

export function BankInfoCard({ personnel }: Props) {
  const hasAnyBankInfo = personnel.bankName || personnel.bankAccount || personnel.cardNumber || personnel.shebaNumber;
  
  if (!hasAnyBankInfo) {
    return null;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>اطلاعات بانکی</CardTitle>
      </CardHeader>
      <CardContent>
        <Table>
          <TableBody>
            {personnel.bankName && (
              <TableRow>
                <TableCell className="text-muted-foreground">بانک</TableCell>
                <TableCell className="text-end">{personnel.bankName}</TableCell>
              </TableRow>
            )}
            {personnel.bankAccount && (
              <TableRow>
                <TableCell className="text-muted-foreground">شماره حساب</TableCell>
                <TableCell className="text-end font-mono" dir="ltr">
                  {maskAccount(personnel.bankAccount)}
                </TableCell>
              </TableRow>
            )}
            {personnel.cardNumber && (
              <TableRow>
                <TableCell className="text-muted-foreground">شماره کارت</TableCell>
                <TableCell className="text-end font-mono" dir="ltr">
                  {maskAccount(personnel.cardNumber)}
                </TableCell>
              </TableRow>
            )}
            {personnel.shebaNumber && (
              <TableRow>
                <TableCell className="text-muted-foreground">شماره شبا</TableCell>
                <TableCell className="text-end font-mono" dir="ltr">
                  {maskAccount(personnel.shebaNumber)}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
