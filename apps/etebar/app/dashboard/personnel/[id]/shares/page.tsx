'use client';

// Source: apps/etebar/app/dashboard/my-shares/page.tsx (نسخه‌ی فقط-نمایش برای مدیر، روی پروفایل پرسنل)

import { useQuery } from '@tanstack/react-query';
import { Skeleton } from '@atlas/ui';
import { SharePlanCard } from '../../../my-shares/_components/share-plan-card';
import { SharePurchaseHistory } from '../../../my-shares/_components/share-purchase-history';
import { usePersonnelContext } from '../components/personnel-context';

interface ShareData {
  personnelId: string;
  quantity: number;
  unitPrice: number;
  issuanceFee: number;
  maxQuantity: number;
  totalValue: string;
  maxPurchasable: number;
  profileComplete: boolean;
  missingProfileFields: string[];
  purchases: {
    id: string;
    quantity: number;
    totalAmount: string;
    status: string;
    paymentMethod: string;
    paidAt: string | null;
    createdAt: string;
  }[];
}

export default function PersonnelSharesPage() {
  const { personnel } = usePersonnelContext();

  const { data, isLoading } = useQuery<{ success: boolean; data: ShareData }>({
    queryKey: ['personnel-shares', personnel.id],
    queryFn: async () => {
      const res = await fetch(`/api/shares/${personnel.id}`);
      if (!res.ok) throw new Error('خطا در دریافت اطلاعات سهام');
      return res.json();
    },
    enabled: !!personnel?.id,
  });

  if (isLoading) {
    return (
      <div className="grid gap-5 lg:gap-7.5">
        <Skeleton className="h-56 w-full rounded-xl" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  const share = data?.data;

  return (
    <div className="flex flex-col gap-5 lg:gap-7.5">
      <SharePlanCard
        share={
          share
            ? {
                ...share,
                purchaseRule: share.maxPurchasable > 0 ? { kind: 'EXACT', quantity: share.maxPurchasable } : { kind: 'BLOCKED' },
              }
            : undefined
        }
        readOnly
      />
      <SharePurchaseHistory purchases={share?.purchases ?? []} />
    </div>
  );
}
