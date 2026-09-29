import { z } from 'zod';
import type { Transition } from 'framer-motion';
import type { TFunction } from 'i18next';
import { Building2, MessageSquarePlus, Plug, Rocket } from 'lucide-react';

// ─── انیمیشن‌های slide ───────────────────────────────────────────────────────

export const slideVariants = {
  enter: (dir: number) => ({ x: dir > 0 ? 60 : -60, opacity: 0 }),
  center: { x: 0, opacity: 1 },
  exit: (dir: number) => ({ x: dir > 0 ? -60 : 60, opacity: 0 }),
};

export const transition: Transition = { duration: 0.28, ease: [0.4, 0, 0.2, 1] as const };

// ─── تعداد مراحل ──────────────────────────────────────────────────────────────

export function getSteps(t: TFunction) {
  return [
    { id: 1, label: t('welcome.wizard.steps.welcome'), icon: Rocket },
    { id: 2, label: t('welcome.wizard.steps.workspace'), icon: Building2 },
    { id: 3, label: t('welcome.wizard.steps.channel'), icon: Plug },
    { id: 4, label: t('welcome.wizard.steps.firstMessage'), icon: MessageSquarePlus },
  ];
}

// ─── Zod schema محیط کاری ─────────────────────────────────────────────────────

export function buildWorkspaceSchema(t: TFunction) {
  return z.object({
    name: z.string().min(2, t('welcome.workspaceSchema.nameMin')).max(100),
    type: z.enum(['personal', 'team', 'organization']),
    description: z.string().max(300).optional(),
  });
}
export type WorkspaceForm = z.infer<ReturnType<typeof buildWorkspaceSchema>>;

// ─── تعاریف نوع محیط کاری ──────────────────────────────────────────────────────

export function getWorkspaceTypes(t: TFunction) {
  return [
    {
      value: 'personal' as const,
      icon: '👤',
      label: t('welcome.workspaceTypes.personal.label'),
      description: t('welcome.workspaceTypes.personal.description'),
      features: [
        t('welcome.workspaceTypes.personal.feature1'),
        t('welcome.workspaceTypes.personal.feature2'),
        t('welcome.workspaceTypes.personal.feature3'),
      ],
    },
    {
      value: 'team' as const,
      icon: '👥',
      label: t('welcome.workspaceTypes.team.label'),
      description: t('welcome.workspaceTypes.team.description'),
      features: [
        t('welcome.workspaceTypes.team.feature1'),
        t('welcome.workspaceTypes.team.feature2'),
        t('welcome.workspaceTypes.team.feature3'),
      ],
    },
    {
      value: 'organization' as const,
      icon: '🏢',
      label: t('welcome.workspaceTypes.organization.label'),
      description: t('welcome.workspaceTypes.organization.description'),
      features: [
        t('welcome.workspaceTypes.organization.feature1'),
        t('welcome.workspaceTypes.organization.feature2'),
        t('welcome.workspaceTypes.organization.feature3'),
      ],
    },
  ];
}

// ─── مرحله ۳: اتصال کانال ────────────────────────────────────────────────────

export function getChannels(t: TFunction) {
  return [
    { id: 'eitaa', name: t('welcome.channels.eitaa'), logo: 'eitaa.svg', available: true, path: '/channels/eitaa/connect' },
    { id: 'rubika', name: t('welcome.channels.rubika'), logo: 'rubika.svg', available: true, path: '/channels/rubika/connect' },
    { id: 'bale', name: t('welcome.channels.bale'), logo: 'bale.svg', available: false },
    { id: 'gap', name: t('welcome.channels.gap'), logo: 'gap.svg', available: false },
    { id: 'igap', name: t('welcome.channels.igap'), logo: 'igap.svg', available: false },
    { id: 'soroush', name: t('welcome.channels.soroush'), logo: 'soroush-plus.svg', available: false },
  ];
}
