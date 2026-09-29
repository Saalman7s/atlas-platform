'use client';

import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export interface FaqItem {
  title: string;
  text: string;
}

export type FaqItems = Array<FaqItem>;

interface FaqProps {
  title?: string;
  items?: FaqItems;
}

function getDefaultItems(t: TFunction): FaqItems {
  return [
    {
      title: t('partials.faq.items.pricing.title'),
      text: t('partials.faq.items.pricing.text'),
    },
    {
      title: t('partials.faq.items.paymentMethods.title'),
      text: t('partials.faq.items.paymentMethods.text'),
    },
    {
      title: t('partials.faq.items.hiddenFees.title'),
      text: t('partials.faq.items.hiddenFees.text'),
    },
    {
      title: t('partials.faq.items.annualDiscount.title'),
      text: t('partials.faq.items.annualDiscount.text'),
    },
    {
      title: t('partials.faq.items.cancelRefund.title'),
      text: t('partials.faq.items.cancelRefund.text'),
    },
    {
      title: t('partials.faq.items.upgrade.title'),
      text: t('partials.faq.items.upgrade.text'),
    },
  ];
}

export function Faq({
  title,
  items,
}: FaqProps) {
  const { t } = useTranslation();
  const resolvedTitle = title ?? t('partials.faq.title');
  const resolvedItems = items ?? getDefaultItems(t);
  const generateItems = () => {
    return (
      <Accordion type="single" collapsible>
        {resolvedItems.map((item, index) => (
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
        <CardTitle>{resolvedTitle}</CardTitle>
      </CardHeader>
      <CardContent className="py-3">{generateItems()}</CardContent>
    </Card>
  );
}
