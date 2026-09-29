'use client';

import { Fragment, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toAbsoluteUrl } from '@/lib/helpers';
import { Card, CardContent } from '@/components/ui/card';

interface IChannelStatsItem {
  logo: string;
  logoDark?: string;
  info: string;
  desc: string;
  path: string;
}

type IChannelStatsItems = Array<IChannelStatsItem>;

interface IChannelStatsProps {
  channelCounts?: Record<string, number>;
}

const ChannelStats = ({ channelCounts }: IChannelStatsProps) => {
  const { t } = useTranslation();
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    const checkDarkMode = () => {
      setIsDark(document.documentElement.classList.contains('dark'));
    };
    checkDarkMode();
    const observer = new MutationObserver(checkDarkMode);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });
    return () => observer.disconnect();
  }, []);

  const items: IChannelStatsItems = [
    {
      logo: 'eitaa.svg',
      info: channelCounts ? String(channelCounts['EITAA'] ?? 0) : '—',
      desc: t('dashboard.stats.eitaa_channels'),
      path: '/channels?platform=EITAA',
    },
    {
      logo: 'rubika.svg',
      info: channelCounts ? String(channelCounts['RUBIKA'] ?? 0) : '—',
      desc: t('dashboard.stats.rubika_channels'),
      path: '/channels?platform=RUBIKA',
    },
    {
      logo: 'bale.svg',
      info: channelCounts ? String(channelCounts['BALE'] ?? 0) : '—',
      desc: t('dashboard.stats.bale_channels'),
      path: '/channels?platform=BALE',
    },
    {
      logo: 'gap.svg',
      info: channelCounts ? String(channelCounts['GAP'] ?? 0) : '—',
      desc: t('dashboard.stats.gap_channels'),
      path: '/channels?platform=GAP',
    },
  ];

  const bgImage = isDark
    ? toAbsoluteUrl('/media/images/2600x1600/bg-3-dark.png')
    : toAbsoluteUrl('/media/images/2600x1600/bg-3.png');

  const renderItem = (item: IChannelStatsItem, index: number) => {
    return (
      <Card key={index}>
        <CardContent
          className="p-0 flex flex-col justify-between gap-6 h-full bg-cover rtl:bg-[left_top_-1.7rem] bg-[right_top_-1.7rem] bg-no-repeat"
          style={{ backgroundImage: `url('${bgImage}')` }}
        >
          {item.logoDark ? (
            <>
              <img
                src={toAbsoluteUrl(`/media/brand-logos/${item.logo}`)}
                className="dark:hidden w-7 mt-4 ms-5"
                alt={item.desc}
              />
              <img
                src={toAbsoluteUrl(`/media/brand-logos/${item.logoDark}`)}
                className="light:hidden w-7 mt-4 ms-5"
                alt={item.desc}
              />
            </>
          ) : (
            <img
              src={toAbsoluteUrl(`/media/brand-logos/${item.logo}`)}
              className="w-7 mt-4 ms-5"
              alt={item.desc}
            />
          )}
          <div className="flex flex-col gap-1 pb-4 px-5">
            <span className="text-3xl font-semibold text-mono">
              {item.info}
            </span>
            <span className="text-sm font-normal text-muted-foreground">
              {item.desc}
            </span>
          </div>
        </CardContent>
      </Card>
    );
  };

  return (
    <Fragment>{items.map((item, index) => renderItem(item, index))}</Fragment>
  );
};

export { ChannelStats, type IChannelStatsItem, type IChannelStatsItems };
