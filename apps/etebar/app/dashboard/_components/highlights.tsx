import Link from 'next/link';
import {
  RemixiconComponentType,
  RiBankLine,
  RiFacebookCircleLine,
  RiGoogleLine,
  RiInstagramLine,
  RiStore2Line,
} from '@remixicon/react';
import {
  ArrowDown,
  ArrowUp,
  EllipsisVertical,
  type LucideIcon,
} from 'lucide-react';
import { Badge, BadgeDot } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatNumber } from '@/lib/utils/format';

interface IHighlightsRow {
  icon: LucideIcon | RemixiconComponentType;
  text: string;
  total: number;
  stats?: number;
  increase?: boolean;
  href?: string;
}
type IHighlightsRows = Array<IHighlightsRow>;

interface IHighlightsItem {
  badgeColor: string;
  label: string;
}
type IHighlightsItems = Array<IHighlightsItem>;

interface IHighlightsProps {
  alerts: {
    overdueInstallments: { count: number; amount: number }
    expiringContracts: number
    overBudgetPromotions: number
    pendingExpenses: number
  }
}

const Highlights = ({ alerts }: IHighlightsProps) => {
  const totalAlerts = alerts.overdueInstallments.count + alerts.expiringContracts + alerts.pendingExpenses;
  
  const rows: IHighlightsRows = [
    { icon: RiStore2Line, text: 'اقساط معوق', total: alerts.overdueInstallments.count, href: '/dashboard/installments/overdue' },
    { icon: RiBankLine, text: 'قراردادهای در حال انقضا', total: alerts.expiringContracts, href: '/dashboard/contracts' },
    { icon: RiFacebookCircleLine, text: 'هزینه‌های در انتظار', total: alerts.pendingExpenses, href: '/dashboard/expenses' },
  ];

  const items: IHighlightsItems = [
    { badgeColor: 'bg-destructive', label: 'اقساط معوق' },
    { badgeColor: 'bg-amber-500', label: 'قراردادها' },
    { badgeColor: 'bg-primary', label: 'هزینه‌ها' },
  ];

  const renderRow = (row: IHighlightsRow, index: number) => {
    return (
      <div
        key={index}
        className="flex items-center justify-between flex-wrap gap-2"
      >
        <Link href={row.href || '#'} className="flex items-center justify-between flex-1">
          <div className="flex items-center gap-1.5">
            <row.icon className="size-4.5 text-muted-foreground" />
            <span className="text-sm font-normal text-mono">{row.text}</span>
          </div>
          <div className="flex items-center text-sm font-medium text-foreground gap-6">
            <span className="lg:text-right">{formatNumber(row.total)}</span>
            {row.stats !== undefined && (
              <span className="flex items-center justify-end gap-1">
                {row.increase ? (
                  <ArrowUp className="text-green-500 size-4" />
                ) : (
                  <ArrowDown className="text-destructive size-4" />
                )}
                {row.stats}%
              </span>
            )}
          </div>
        </Link>
      </div>
    );
  };

  const renderItem = (item: IHighlightsItem, index: number) => {
    return (
      <div key={index} className="flex items-center gap-1.5">
        <BadgeDot className={item.badgeColor} />
        <span className="text-sm font-normal text-foreground">
          {item.label}
        </span>
      </div>
    );
  };

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>هشدارها و اعلان‌ها</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4 p-5 lg:p-7.5 lg:pt-4">
        <div className="flex flex-col gap-0.5">
          <span className="text-sm font-normal text-muted-foreground">
            موارد نیازمند توجه
          </span>
          <div className="flex items-center gap-2.5">
            <span className="text-3xl font-semibold text-mono">{totalAlerts}</span>
            <Badge size="sm" variant="destructive" appearance="light">
              فوری
            </Badge>
          </div>
        </div>
        <div className="flex items-center gap-1 mb-1.5">
          <div className="bg-destructive h-2 w-full max-w-[60%] rounded-xs"></div>
          <div className="bg-amber-500 h-2 w-full max-w-[25%] rounded-xs"></div>
          <div className="bg-primary h-2 w-full max-w-[15%] rounded-xs"></div>
        </div>
        <div className="flex items-center flex-wrap gap-4 mb-1">
          {items.map((item, index) => {
            return renderItem(item, index);
          })}
        </div>
        <div className="border-b border-input"></div>
        <div className="grid gap-3">{rows.map(renderRow)}</div>
      </CardContent>
    </Card>
  );
};

export {
  Highlights,
  type IHighlightsRow,
  type IHighlightsRows,
  type IHighlightsItem,
  type IHighlightsItems,
  type IHighlightsProps,
};
