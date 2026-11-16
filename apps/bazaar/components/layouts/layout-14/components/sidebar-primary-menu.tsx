// Source: apps/etebar/components/layouts/sidebar/sidebar-menu.tsx — که خودش از
// vendor/metronic/.../app/components/layouts/demo1/components/sidebar-menu.tsx گرفته
// شده (همان دمویی که سایدبارش منوهای کرکره‌ای تودرتو دارد). تا فاز ۲۷ این‌جا نسخهٔ
// «گروه تخت + برچسب» ی layout-14 بود؛ کارت ۲۶ به درخواست ۰۴ به سرگروه کرکره‌ای رفت،
// پس منبع هم عوض شد (ظاهر سرگروه/زیرسرگروه مال demo1 است، قاب و اندازه‌ها مال layout-14).
//
// انحراف‌های عمدی از هر دو منبع:
//  ۱. درخت از config/menu.ts بازار می‌آید و بازگشتی (recursive) رندر می‌شود — etebar
//     فقط یک سطح فرزند را می‌شناسد، ما دو سطح لازم داریم («اطلاعات پایه ⟵ اشخاص»).
//  ۲. گیت نقش/پرچم ماژول روی سرگروه هم اعمال می‌شود و سرگروهی که هیچ فرزند دیدنی
//     ندارد خودش حذف می‌شود (کارت ۲۶).
//  ۳. ق۴ (کرکره‌ها یکی‌یکی): type="single" + collapsible، و سرگروه صفحهٔ فعلی خودکار
//     باز می‌شود — هم روی بار اول و هم با جابه‌جایی مسیر (کلید remount پایین).
//  ۴. فیلتر TOOLBAR_PATHS برداشته شد: درخت تأییدشدهٔ ۰۴ «فروش/کالاها/فاکتورها/مرجوعی»
//     را صریح زیر سرگروه‌ها آورده. نوار هدر همان چهار میان‌بر را جدا دارد.
//  ۵. «پروفایل» همچنان از سایدبار بیرون است (در منوی کاربر هدر).
'use client';

import { useCallback, useMemo } from 'react';
import {
  AccordionMenu,
  AccordionMenuGroup,
  AccordionMenuItem,
  AccordionMenuSub,
  AccordionMenuSubContent,
  AccordionMenuSubTrigger,
  ComingSoonBadge,
  comingSoonToast,
  KeenIcon,
  type AccordionMenuClassNames,
} from '@atlas/ui';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import { sidebarMenu, type MenuItem } from '@/config/menu';
import { useStoreSettings } from '@/providers/store-settings-provider';
import type { StoreSettings } from '@/lib/store-settings';

/** سرگروه مسیر ندارد، پس مقدار آکاردئونش از عنوانش ساخته می‌شود (عنوان‌ها یکتا هستند) */
function nodeValue(item: MenuItem, index: number): string {
  return item.path ?? `head:${item.title ?? index}`;
}

/** ردیف «ایجاد …» مسیر واقعی نیست (query دارد) و هرگز نباید «صفحهٔ فعلی» شمرده شود */
function isRoutePath(path: string | undefined): path is string {
  return typeof path === 'string' && path.length > 0 && !path.includes('?');
}

export function SidebarPrimaryMenu() {
  const pathname = usePathname();
  const { data: session } = useSession();
  const { settings } = useStoreSettings();
  const role = (session?.user as { role?: string } | undefined)?.role ?? '';

  // گیت نقش + پرچم ماژول، یکسان برای سرگروه و برگ. سرگروهی که هیچ فرزند دیدنی
  // نمانده باشد، خودش هم دیده نمی‌شود (کارت ۲۶).
  const visible = useMemo(() => {
    const featureOn = (feature: MenuItem['feature']): boolean => {
      if (!feature) return true;
      const flags: Record<NonNullable<MenuItem['feature']>, keyof StoreSettings> = {
        sponsor: 'featureSponsor',
        exhibition: 'featureExhibition',
        capital: 'featureCapital',
        accounting: 'featureAccounting',
        fixedAssets: 'featureFixedAssets',
        // فاز ۲۷ کارت ۲۴ (Q37=الف) — «پارتی و انقضا» و «سریال‌های ناتمام»
        tracing: 'featureTracing',
      };
      return Boolean(settings[flags[feature]]);
    };

    const prune = (items: MenuItem[]): MenuItem[] =>
      items.reduce<MenuItem[]>((kept, item) => {
        if (item.path === '/profile') return kept; // پروفایل در منوی کاربر هدر است
        if (item.roles && item.roles.length > 0 && !item.roles.includes(role)) return kept;
        if (!featureOn(item.feature)) return kept;
        if (item.children) {
          const children = prune(item.children);
          if (children.length === 0) return kept; // سرگروه بی‌فرزند دیدنی = مخفی
          kept.push({ ...item, children });
          return kept;
        }
        if (!item.path) return kept;
        kept.push(item);
        return kept;
      }, []);

    return prune(sidebarMenu);
  }, [role, settings]);

  // بهترین تطبیق مسیر: بلندترین مسیرِ منو که زیرشاخهٔ آدرس فعلی است. بهبود نسبت به
  // قبل — تا دیروز هم «انبار» (/inventory) و هم «دفتر مغایرت» (/inventory/discrepancies)
  // با هم هایلایت می‌شدند (همین‌طور /reports و /settlement)؛ حالا فقط دقیق‌ترین ردیف.
  const activePath = useMemo(() => {
    let best = '';
    const walk = (items: MenuItem[]) => {
      for (const item of items) {
        if (isRoutePath(item.path)) {
          const hit = pathname === item.path || (item.path.length > 1 && pathname.startsWith(`${item.path}/`));
          if (hit && item.path.length > best.length) best = item.path;
        }
        if (item.children) walk(item.children);
      }
    };
    walk(visible);
    return best;
  }, [visible, pathname]);

  const matchPath = useCallback((value: string) => value !== '' && value === activePath, [activePath]);

  // ق۴: سرگروهِ صفحهٔ فعلی خودکار باز است. AccordionMenu حالت اولیهٔ بازشده‌ها را فقط
  // روی mount حساب می‌کند (useState بی sync بعدی)، پس با جابه‌جایی مسیر به سرگروهی
  // دیگر، کلید عوض می‌شود و درخت دوباره با سرگروه درست باز می‌شود. جابه‌جایی داخل
  // یک سرگروه کلید را عوض نمی‌کند، پس کرکرهٔ باز سر جایش می‌ماند.
  const activeHead = useMemo(() => {
    const contains = (item: MenuItem): boolean =>
      (isRoutePath(item.path) && item.path === activePath) || (item.children?.some(contains) ?? false);
    const head = visible.find(contains);
    return head ? nodeValue(head, 0) : 'none';
  }, [visible, activePath]);

  const classNames: AccordionMenuClassNames = {
    root: 'space-y-1 px-2.5 pb-4',
    group: 'gap-px',
    item: 'h-8.5 px-2.5 text-sm font-normal text-foreground hover:text-primary data-[selected=true]:bg-muted data-[selected=true]:text-primary',
    sub: '',
    subTrigger:
      'h-8.5 px-2.5 text-sm font-medium text-foreground hover:text-primary data-[state=open]:text-primary',
    subContent: 'py-0 ps-3.5',
  };

  const renderItem = (item: MenuItem, index: number) => {
    const value = nodeValue(item, index);

    if (item.children) {
      return (
        <AccordionMenuSub key={value} value={value}>
          <AccordionMenuSubTrigger className="flex items-center gap-2">
            {item.icon && <KeenIcon icon={item.icon} className="size-4 opacity-60" />}
            <span data-slot="accordion-menu-title" className="flex-1 truncate text-start">
              {item.title}
            </span>
          </AccordionMenuSubTrigger>
          <AccordionMenuSubContent type="single" collapsible parentValue={value}>
            <AccordionMenuGroup>{item.children.map(renderItem)}</AccordionMenuGroup>
          </AccordionMenuSubContent>
        </AccordionMenuSub>
      );
    }

    return (
      <AccordionMenuItem key={value} value={value}>
        <Link
          href={item.path!}
          onClick={item.comingSoon ? () => comingSoonToast(item.title, item.expectedSprint) : undefined}
        >
          {item.icon && <KeenIcon icon={item.icon} className="size-4 opacity-60" />}
          <span className="flex-1 truncate">{item.title}</span>
          {item.comingSoon && <ComingSoonBadge expectedSprint={item.expectedSprint} />}
        </Link>
      </AccordionMenuItem>
    );
  };

  return (
    <AccordionMenu
      key={activeHead}
      selectedValue={activePath}
      matchPath={matchPath}
      type="single"
      collapsible
      classNames={classNames}
    >
      {visible.map(renderItem)}
    </AccordionMenu>
  );
}
