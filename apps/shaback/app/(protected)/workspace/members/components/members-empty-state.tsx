import { UserRoundPlus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { Button } from '@/components/ui/button';

interface MembersEmptyStateProps {
  onInvite: () => void;
}

export function MembersEmptyState({ onInvite }: MembersEmptyStateProps) {
  const { t } = useTranslation();

  return (
    <div className="flex flex-col items-center gap-5 py-10 px-6">
      <div className="flex flex-col gap-3 text-center max-w-sm">
        <h2 className="text-lg font-semibold">{t('workspace.members.emptyState.title')}</h2>
        <p className="text-sm text-muted-foreground">
          {t('workspace.members.emptyState.description')}
        </p>
      </div>
      <Button onClick={onInvite}>
        <UserRoundPlus className="size-4" />
        {t('workspace.members.emptyState.addFirstMember')}
      </Button>
      <Accordion type="multiple" className="w-full max-w-lg">
        <AccordionItem value="q1">
          <AccordionTrigger>{t('workspace.members.emptyState.faq.q1.question')}</AccordionTrigger>
          <AccordionContent>
            {t('workspace.members.emptyState.faq.q1.answer')}
          </AccordionContent>
        </AccordionItem>
        <AccordionItem value="q2">
          <AccordionTrigger>{t('workspace.members.emptyState.faq.q2.question')}</AccordionTrigger>
          <AccordionContent>
            <strong>{t('workspace.members.emptyState.faq.q2.ownerLabel')}</strong>{' '}
            {t('workspace.members.emptyState.faq.q2.ownerDesc')}{' '}
            <strong>{t('workspace.members.emptyState.faq.q2.adminLabel')}</strong>{' '}
            {t('workspace.members.emptyState.faq.q2.adminDesc')}{' '}
            <strong>{t('workspace.members.emptyState.faq.q2.memberLabel')}</strong>{' '}
            {t('workspace.members.emptyState.faq.q2.memberDesc')}
          </AccordionContent>
        </AccordionItem>
        <AccordionItem value="q3">
          <AccordionTrigger>
            {t('workspace.members.emptyState.faq.q3.question')}
          </AccordionTrigger>
          <AccordionContent>
            {t('workspace.members.emptyState.faq.q3.answer')}
          </AccordionContent>
        </AccordionItem>
        <AccordionItem value="q4">
          <AccordionTrigger>
            {t('workspace.members.emptyState.faq.q4.question')}
          </AccordionTrigger>
          <AccordionContent>
            {t('workspace.members.emptyState.faq.q4.answer')}
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </div>
  );
}
