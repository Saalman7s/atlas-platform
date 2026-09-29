'use client';

import { Info, Shield } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export interface ConnectFaqItem {
  title: string;
  text: string;
}

interface ConnectSidebarProps {
  tips: string[];
  security: string[];
  faq: ConnectFaqItem[];
}

export function ConnectSidebar({ tips, security, faq }: ConnectSidebarProps) {
  const { t } = useTranslation();
  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-sm font-semibold">
            <Info className="size-4 text-muted-foreground" />
            {t('channels.connectSidebar.tipsTitle')}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2.5 text-sm text-secondary-foreground">
          {tips.map((tip, idx) => (
            <p key={idx}>• {tip}</p>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-sm font-semibold">
            <Shield className="size-4 text-muted-foreground" />
            {t('channels.connectSidebar.securityTitle')}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2.5 text-sm text-secondary-foreground">
          {security.map((item, idx) => (
            <p key={idx}>• {item}</p>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-semibold">{t('channels.connectSidebar.faqTitle')}</CardTitle>
        </CardHeader>
        <CardContent className="py-3">
          <Accordion type="single" collapsible>
            {faq.map((item, idx) => (
              <AccordionItem key={idx} value={`faq-${idx}`}>
                <AccordionTrigger className="text-sm text-start">
                  {item.title}
                </AccordionTrigger>
                <AccordionContent>
                  <span className="text-sm text-muted-foreground">
                    {item.text}
                  </span>
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </CardContent>
      </Card>
    </>
  );
}
