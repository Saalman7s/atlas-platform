import { useTranslation } from 'react-i18next';
import { Info } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';

export function TeamsSidebar() {
  const { t } = useTranslation();

  return (
    <div className="xl:col-span-1 space-y-5">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-sm font-semibold">
            <Info className="size-4 text-muted-foreground" />
            {t('workspace.teams.sidebar.guideTitle')}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2.5 text-sm text-secondary-foreground">
          <p>• {t('workspace.teams.sidebar.guide1')}</p>
          <p>• {t('workspace.teams.sidebar.guide2')}</p>
          <p>• {t('workspace.teams.sidebar.guide3')}</p>
          <p>• {t('workspace.teams.sidebar.guide4')}</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-semibold">{t('workspace.teams.sidebar.faqTitle')}</CardTitle>
        </CardHeader>
        <CardContent className="py-3">
          <Accordion type="single" collapsible>
            <AccordionItem value="faq-0">
              <AccordionTrigger className="text-sm text-start">
                {t('workspace.teams.sidebar.faq0.question')}
              </AccordionTrigger>
              <AccordionContent>
                <span className="text-sm text-muted-foreground">
                  {t('workspace.teams.sidebar.faq0.answer')}
                </span>
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="faq-1">
              <AccordionTrigger className="text-sm text-start">
                {t('workspace.teams.sidebar.faq1.question')}
              </AccordionTrigger>
              <AccordionContent>
                <span className="text-sm text-muted-foreground">
                  {t('workspace.teams.sidebar.faq1.answer')}
                </span>
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </CardContent>
      </Card>
    </div>
  );
}
