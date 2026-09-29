'use client';

import { useTranslation } from 'react-i18next';
import { MenuConfig, MenuItem } from '@/config/types';
import { MegaMenuFooter, MegaMenuSubDefault } from './components';

const MegaMenuSubNetwork = ({ items }: { items: MenuConfig }) => {
  const { t } = useTranslation();
  const networkItem = items[3];
  const networkItemGeneral = networkItem.children
    ? networkItem.children[0]
    : {};
  const networkItemOthers = networkItem.children ? networkItem.children[1] : {};

  return (
    <div className="w-full gap-0 lg:w-[875px]">
      <div className="pt-4 pb-2 lg:p-7.5">
        <div className="grid lg:grid-cols-2 gap-5 lg:gap-10">
          <div className="flex flex-col">
            <h3 className="text-sm text-foreground font-semibold leading-none ps-2.5 mb-2 lg:mb-4">
              {t(networkItemGeneral.title!)}
            </h3>
            <div className="space-y-0.5">
              {networkItemGeneral.children &&
                MegaMenuSubDefault(networkItemGeneral.children)}
            </div>
          </div>
          <div className="flex flex-col">
            <h3 className="text-sm text-foreground font-semibold leading-none ps-2.5 mb-2 lg:mb-4">
              {t(networkItemOthers.title!)}
            </h3>
            <div className="grid lg:grid-cols-1 lg:gap-5">
              {networkItemOthers.children?.map((item: MenuItem, index) => {
                return (
                  <div key={`network-sub-${index}`} className="space-y-0.5">
                    <h4 className="text-xs text-foreground font-semibold leading-none ps-2.5 mb-2">
                      {t(item.title!)}
                      {item.badge && (
                        <span className="text-muted-foreground font-normal ms-1">
                          {t(item.badge)}
                        </span>
                      )}
                    </h4>
                    {item.children && MegaMenuSubDefault(item.children)}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
      <MegaMenuFooter />
    </div>
  );
};

export { MegaMenuSubNetwork };
