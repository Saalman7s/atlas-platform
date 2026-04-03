import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

const empTypeLabel: Record<string, string> = {
  PERMANENT: 'رسمی', CONTRACT: 'قراردادی', TEMPORARY: 'پیمانی', HOURLY: 'ساعتی',
};

interface Props {
  personnel: {
    id: string;
    department?: string | null;
    position?: string | null;
    employmentType: string;
    employmentDate?: Date | null;
    monthlyLimit: unknown;
    currentDebt: unknown;
    bankName?: string | null;
    bankAccount?: string | null;
    shebaNumber?: string | null;
  };
}

function fmt(n: unknown) {
  if (!n || Number(n) === 0) return '۰ ریال';
  return new Intl.NumberFormat('fa-IR').format(Number(n)) + ' ریال';
}

function fmtDate(d: Date | null | undefined) {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('fa-IR');
}

function maskAccount(s: string | null | undefined) {
  if (!s) return '—';
  if (s.length <= 8) return s;
  return s.slice(0, 4) + '****' + s.slice(-4);
}

export function WorkExperienceCard({ personnel: p }: Props) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>اطلاعات شغلی</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid gap-y-5">
          <div className="flex align-start gap-3.5">
            <div className="flex flex-col gap-1">
              <span className="text-sm font-medium text-primary leading-none">
                {p.department ?? 'واحد سازمانی'}
              </span>
              <span className="text-sm font-medium text-mono">
                {p.position ?? '—'}
              </span>
              <span className="text-xs text-secondary-foreground leading-none">
                {fmtDate(p.employmentDate)} — اکنون
              </span>
            </div>
          </div>

          <div className="text-secondary-foreground font-semibold text-sm leading-none">نوع استخدام</div>
          <div className="flex align-start gap-3.5">
            <div className="flex flex-col gap-1">
              <Badge variant="secondary" appearance="light" size="sm" className="w-fit">
                {empTypeLabel[p.employmentType] ?? p.employmentType}
              </Badge>
            </div>
          </div>

          <div className="text-secondary-foreground font-semibold text-sm leading-none">اطلاعات مالی</div>
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-0.5">
              <span className="text-xs text-secondary-foreground">سقف اعتبار ماهانه</span>
              <span className="text-sm font-semibold text-primary">{fmt(p.monthlyLimit)}</span>
            </div>
            <div className="flex flex-col gap-0.5">
              <span className="text-xs text-secondary-foreground">بدهی فعلی</span>
              <span className="text-sm font-semibold text-destructive">{fmt(p.currentDebt)}</span>
            </div>
          </div>

          {(p.bankName || p.bankAccount) && (
            <>
              <div className="text-secondary-foreground font-semibold text-sm leading-none">اطلاعات بانکی</div>
              <div className="flex flex-col gap-1">
                {p.bankName && <span className="text-sm text-mono">بانک {p.bankName}</span>}
                {p.bankAccount && <span className="text-sm text-secondary-foreground" dir="ltr">{maskAccount(p.bankAccount)}</span>}
                {p.shebaNumber && <span className="text-xs text-secondary-foreground" dir="ltr">IR{p.shebaNumber.replace(/^IR/, '')}</span>}
              </div>
            </>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
