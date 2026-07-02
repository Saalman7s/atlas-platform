'use client';

// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/user-management/users/[id]/logs/page.tsx (pattern)

import { Card, CardHeader, CardHeading, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { KeenIcon } from '@/components/ui/keenicons';
import { toJalaliDateTime } from '@atlas/persian-date';
import { useOrderContext } from '../components/order-context';
import { getFileTypeLabel } from '../constants/status';

function formatSize(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function OrderFilesPage() {
  const { order } = useOrderContext();

  if (order.files.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardHeading>فایل‌های سفارش</CardHeading>
        </CardHeader>
        <CardContent>
          <p className="py-8 text-center text-sm text-muted-foreground">
            هنوز فایلی برای این سفارش تولید نشده است.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardHeading>فایل‌های سفارش</CardHeading>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col gap-2.5">
          {order.files.map((file) => (
            <div
              key={file.id}
              className="flex items-center justify-between gap-3 rounded-lg border border-border px-4 py-3"
            >
              <div className="flex items-center gap-3">
                <KeenIcon icon="file" className="text-lg text-muted-foreground" />
                <div className="flex flex-col gap-0.5">
                  <div className="flex items-center gap-2">
                    <Badge variant="outline">{getFileTypeLabel(file.type)}</Badge>
                    <span className="text-xs text-muted-foreground">{file.mimeType}</span>
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {formatSize(file.sizeBytes)} · {toJalaliDateTime(file.createdAt)}
                  </span>
                </div>
              </div>
              <Button variant="outline" size="sm" asChild>
                <a href={file.downloadUrl} target="_blank" rel="noopener noreferrer">
                  <KeenIcon icon="exit-down" className="me-1.5" />
                  دانلود
                </a>
              </Button>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
