import { ServiceType } from '../types/enums';

export type ServiceCatalogEntry = {
  labelFa: string;
  defaultPrice: number;
};

// Single source of truth for the 6 AI print services: keys (ServiceType),
// Persian labels, and default prices (Toman). Consumed by pricing.service.ts,
// the dashboard's orders/new page, and wp-orders.service.ts::toServiceType.
// PHP (plugins/ai-print-wp) can't import this directly — its copies are kept
// in sync manually; see the comment in ProductFields.php.
export const SERVICE_CATALOG: Record<ServiceType, ServiceCatalogEntry> = {
  [ServiceType.PORTRAIT_RETOUCH]: { labelFa: 'روتوش پرتره', defaultPrice: 120_000 },
  [ServiceType.BACKGROUND_REMOVE]: { labelFa: 'حذف پس‌زمینه', defaultPrice: 90_000 },
  [ServiceType.ARTISTIC_STYLE]: { labelFa: 'تبدیل هنری', defaultPrice: 150_000 },
  [ServiceType.PHOTO_RESTORE]: { labelFa: 'احیای عکس', defaultPrice: 180_000 },
  [ServiceType.CLOTHING_CHANGE]: { labelFa: 'تغییر لباس', defaultPrice: 160_000 },
  [ServiceType.POSTER_CREATE]: { labelFa: 'ساخت پوستر', defaultPrice: 220_000 },
};

export const ALL_SERVICE_TYPES: ServiceType[] = Object.values(ServiceType);
