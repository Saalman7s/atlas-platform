'use client';

import { useMemo, useState } from 'react';
import { Info } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { Button } from '@/components/ui/button';
import { ConnectShell, type ConnectStep } from './connect-shell';
import { ConnectSidebar } from './connect-sidebar';
import { ConnectFieldsStep, type ConnectField } from './connect-fields-step';

function getSteps(t: TFunction): ConnectStep[] {
  return [
    { id: 1, title: t('channels.connectPlaceholder.steps.info.title'), desc: t('channels.connectPlaceholder.steps.info.desc') },
    { id: 2, title: t('channels.connectPlaceholder.steps.confirm.title'), desc: t('channels.connectPlaceholder.steps.confirm.desc') },
  ];
}

function getTips(t: TFunction): string[] {
  return [
    t('channels.connectPlaceholder.tips.adminAccess'),
    t('channels.connectPlaceholder.tips.getFromPanel'),
    t('channels.connectPlaceholder.tips.testPublish'),
  ];
}

function getSecurity(t: TFunction): string[] {
  return [
    t('channels.connectPlaceholder.security.tokenUse'),
    t('channels.connectPlaceholder.security.revokeAnytime'),
    t('channels.connectPlaceholder.security.resync'),
  ];
}

function getFaqItems(t: TFunction) {
  return [
    {
      title: t('channels.connectPlaceholder.faq.whatInfo.title'),
      text: t('channels.connectPlaceholder.faq.whatInfo.text'),
    },
    {
      title: t('channels.connectPlaceholder.faq.whyNotActive.title'),
      text: t('channels.connectPlaceholder.faq.whyNotActive.text'),
    },
    {
      title: t('channels.connectPlaceholder.faq.canChangeLater.title'),
      text: t('channels.connectPlaceholder.faq.canChangeLater.text'),
    },
    {
      title: t('channels.connectPlaceholder.faq.privateData.title'),
      text: t('channels.connectPlaceholder.faq.privateData.text'),
    },
  ];
}

interface ConnectPlaceholderPageProps {
  title: string;
  description: string;
  logo: string;
  fields: ConnectField[];
}

export function ConnectPlaceholderPage({
  title,
  description,
  logo,
  fields,
}: ConnectPlaceholderPageProps) {
  const { t } = useTranslation();
  const [step, setStep] = useState(1);
  const [values, setValues] = useState<Record<string, string>>({});

  const missingRequired = useMemo(
    () => fields.some((field) => field.required && !values[field.name]?.trim()),
    [fields, values],
  );

  return (
    <ConnectShell
      title={title}
      description={description}
      logo={logo}
      logoAlt={title}
      steps={getSteps(t)}
      activeStep={step}
      sidebar={
        <ConnectSidebar tips={getTips(t)} security={getSecurity(t)} faq={getFaqItems(t)} />
      }
    >
      {step === 1 && (
        <div className="space-y-5">
          <ConnectFieldsStep
            fields={fields}
            values={values}
            onChange={(name, value) =>
              setValues((prev) => ({ ...prev, [name]: value }))
            }
          />
          <div className="flex justify-end pt-2 border-t border-border">
            <Button onClick={() => setStep(2)} disabled={missingRequired}>
              {t('channels.connectPlaceholder.confirmInfo')}
            </Button>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-5">
          <div className="flex items-start gap-2 rounded-lg border border-amber-200/60 bg-amber-50/50 dark:border-amber-900/40 dark:bg-amber-900/10 p-4 text-sm">
            <Info className="size-4 mt-0.5 text-amber-600 shrink-0" />
            <p className="text-muted-foreground">
              {t('channels.connectPlaceholder.notConnectedNotice')}
            </p>
          </div>
          <div className="flex items-center justify-between pt-2 border-t border-border">
            <Button variant="outline" onClick={() => setStep(1)}>
              {t('channels.connectPlaceholder.editInfo')}
            </Button>
            <Button disabled>{t('channels.connectPlaceholder.comingSoon')}</Button>
          </div>
        </div>
      )}
    </ConnectShell>
  );
}
