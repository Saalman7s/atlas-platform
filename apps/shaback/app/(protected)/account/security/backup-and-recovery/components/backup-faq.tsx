'use client';

import { useTranslation } from 'react-i18next';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export interface BackupFaqItem {
  title: string;
  text: string;
}

export type BackupFaqItems = Array<BackupFaqItem>;

// Built per render so the questions follow the active language.
function getBackupFaqItems(t: (key: string) => string): BackupFaqItems {
  return [1, 2, 3, 4, 5, 6].map((n) => ({
    title: t(`account.security.backup.faq.q${n}Title`),
    text: t(`account.security.backup.faq.q${n}Text`),
  }));
}

export function BackupFaq() {
  const { t } = useTranslation();
  const backupFaqItems = getBackupFaqItems(t);

  const generateItems = () => {
    return (
      <Accordion type="single" collapsible>
        {backupFaqItems.map((item, index) => (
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
        <CardTitle>{t('account.security.backup.faq.title')}</CardTitle>
      </CardHeader>
      <CardContent className="py-3">{generateItems()}</CardContent>
    </Card>
  );
}
