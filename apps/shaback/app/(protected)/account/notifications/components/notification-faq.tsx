'use client';

import { useTranslation } from 'react-i18next';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export interface NotificationFaqItem {
  title: string;
  text: string;
}

export type NotificationFaqItems = Array<NotificationFaqItem>;

// `t` is threaded in because this list is built outside the component; calling
// t() at module scope would freeze the strings at import time.
const getNotificationFaqItems = (
  t: (key: string) => string,
): NotificationFaqItems => [
  {
    title: t('account.notifications.faq.items.enableBots.title'),
    text: t('account.notifications.faq.items.enableBots.text'),
  },
  {
    title: t('account.notifications.faq.items.smsCost.title'),
    text: t('account.notifications.faq.items.smsCost.text'),
  },
  {
    title: t('account.notifications.faq.items.notSending.title'),
    text: t('account.notifications.faq.items.notSending.text'),
  },
  {
    title: t('account.notifications.faq.items.scheduleTiming.title'),
    text: t('account.notifications.faq.items.scheduleTiming.text'),
  },
  {
    title: t('account.notifications.faq.items.smsTypes.title'),
    text: t('account.notifications.faq.items.smsTypes.text'),
  },
  {
    title: t('account.notifications.faq.items.perWorkspace.title'),
    text: t('account.notifications.faq.items.perWorkspace.text'),
  },
  {
    title: t('account.notifications.faq.items.disableTopic.title'),
    text: t('account.notifications.faq.items.disableTopic.text'),
  },
  {
    title: t('account.notifications.faq.items.teamNotifications.title'),
    text: t('account.notifications.faq.items.teamNotifications.text'),
  },
];

export function NotificationFaq() {
  const { t } = useTranslation();

  const generateItems = () => {
    return (
      <Accordion type="single" collapsible>
        {getNotificationFaqItems(t).map((item, index) => (
          <AccordionItem key={index} value={`item-${index}`}>
            <AccordionTrigger>{item.title}</AccordionTrigger>
            <AccordionContent>{item.text}</AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    );
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('account.notifications.faq.title')}</CardTitle>
      </CardHeader>
      <CardContent className="py-3">{generateItems()}</CardContent>
    </Card>
  );
}
