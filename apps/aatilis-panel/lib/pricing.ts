// src/lib/pricing.ts
//
// منبع صحت قیمت/محدودیت پلن‌ها = جدول pricing_plans در دیتابیس (نه کد اپلیکیشن).
// این ماژول یک لایه‌ی نازک با کش درون‌حافظه‌ای کوتاه‌مدت روی آن جدول است تا
// APIهای پرترافیک (مثل ساخت سایت) هر بار مستقیم رفت‌وبرگشت به دیتابیس نزنند.
// داده‌ها به‌ندرت تغییر می‌کنند (فقط وقتی ادمین آینده آن‌ها را ویرایش کند).
import prisma from '@/lib/prisma';
import type { PlanType, PricingPlan } from '@prisma/aatilis-client';

const CACHE_TTL_MS = 5 * 60 * 1000; // ۵ دقیقه

let cache: { data: PricingPlan[]; expiresAt: number } | null = null;

async function loadAllPricingPlans(): Promise<PricingPlan[]> {
  if (cache && cache.expiresAt > Date.now()) {
    return cache.data;
  }

  const plans = await prisma.pricingPlan.findMany({
    orderBy: { sortOrder: 'asc' },
  });

  cache = { data: plans, expiresAt: Date.now() + CACHE_TTL_MS };
  return plans;
}

/** همه‌ی پلن‌های قیمت‌گذاری فعال، مرتب‌شده برای نمایش در صفحه‌ی قیمت‌گذاری */
export async function getActivePricingPlans(): Promise<PricingPlan[]> {
  const plans = await loadAllPricingPlans();
  return plans.filter((p) => p.isActive);
}

/** یک پلن قیمت‌گذاری مشخص را برمی‌گرداند (فعال یا غیرفعال) */
export async function getPricingPlan(plan: PlanType): Promise<PricingPlan | null> {
  const plans = await loadAllPricingPlans();
  return plans.find((p) => p.plan === plan) ?? null;
}

/** حداکثر تعداد سایت مجاز برای یک نوع پلن — جایگزین PLAN_LIMITS قدیمی hardcoded */
export async function getSitesLimitForPlan(plan: PlanType): Promise<number> {
  const pricingPlan = await getPricingPlan(plan);
  return pricingPlan?.sitesLimit ?? 1;
}

/** پاک‌کردن کش (مثلاً بعد از ویرایش پلن از پنل ادمین آینده) */
export function invalidatePricingPlanCache(): void {
  cache = null;
}
