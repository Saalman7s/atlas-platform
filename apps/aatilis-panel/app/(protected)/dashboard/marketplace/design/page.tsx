'use client';

import { Fragment, useState } from 'react';
import { useDesignPackages, useCreateDesignOrder } from '@/hooks/useAPI';
import { Card, CardContent, CardHeader, CardTitle } from '@atlas/ui';
import { Button } from '@atlas/ui';
import { Check } from 'lucide-react';
import { toast, Toaster } from 'sonner';
import { Container } from '@atlas/ui';
import { Toolbar, ToolbarHeading } from '@/layouts/main/components/toolbar';

export default function DesignPage() {
  const { data: designData, isLoading } = useDesignPackages();
  const createOrder = useCreateDesignOrder();
  const [selectedPackageId, setSelectedPackageId] = useState<string | null>(null);

  const packages = designData?.packages || [];

  const handleOrder = async (packageId: string) => {
    try {
      setSelectedPackageId(packageId);
      await createOrder.mutateAsync({
        packageId,
      });
      toast.success('سفارش طراحی ثبت شد. لطفا برای پرداخت منتظر بمانید');
      setSelectedPackageId(null);
    } catch (error: any) {
      toast.error(error.message || 'خطا در ثبت سفارش');
      setSelectedPackageId(null);
    }
  };

  return (
    <Fragment>
      <Toaster />
      <Container>
        <Toolbar>
          <ToolbarHeading
            title="خدمات طراحی"
            description="بسته‌های طراحی حرفه‌ای برای سایت شما"
          />
        </Toolbar>
      </Container>

      <Container>
        <div className="space-y-6">
          {isLoading ? (
            <p className="text-center text-muted-foreground">در حال بارگذاری...</p>
          ) : packages.length === 0 ? (
            <p className="text-center text-muted-foreground">هنوز بسته‌ای قابل‌دسترس نیست</p>
          ) : (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
              {packages.map((pkg: any) => (
                <Card
                  key={pkg.id}
                  className={`relative transition ${
                    selectedPackageId === pkg.id ? 'ring-2 ring-primary' : ''
                  }`}
                >
                  <CardHeader>
                    <CardTitle className="text-lg">{pkg.name}</CardTitle>
                    <p className="text-sm text-muted-foreground mt-1">
                      {pkg.deliveryDays} روز کاری
                    </p>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="py-4 border-y">
                      <p className="text-3xl font-bold">
                        {(pkg.price / 1000000).toFixed(1)}M
                      </p>
                      <p className="text-xs text-muted-foreground">تومان</p>
                    </div>

                    {pkg.features && (
                      <ul className="space-y-2 text-sm">
                        {pkg.features.map((feature: string, idx: number) => (
                          <li key={idx} className="flex items-start gap-2">
                            <Check className="w-4 h-4 text-green-600 flex-shrink-0 mt-0.5" />
                            <span>{feature}</span>
                          </li>
                        ))}
                      </ul>
                    )}

                    <Button
                      onClick={() => handleOrder(pkg.id)}
                      disabled={createOrder.isPending}
                      className="w-full"
                    >
                      {createOrder.isPending && selectedPackageId === pkg.id
                        ? 'در حال ثبت...'
                        : 'سفارش'}
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </Container>
    </Fragment>
  );
}
