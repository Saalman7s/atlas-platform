import type { ChannelPlatform } from '@/types';
import type { TFunction } from 'i18next';

export const PLATFORM_LOGO: Record<ChannelPlatform, string> = {
  EITAA: '/media/brand-logos/eitaa.svg',
  BALE: '/media/brand-logos/bale.svg',
  RUBIKA: '/media/brand-logos/rubika.svg',
  SOROUSH: '/media/brand-logos/soroush-plus.svg',
  IGAP: '/media/brand-logos/igap.svg',
  GAP: '/media/brand-logos/gap.svg',
  APARAT: '/media/brand-logos/aparat.svg',
  TELEGRAM: '/media/brand-logos/telegram.svg',
  WORDPRESS: '/media/brand-logos/wordpress.svg',
};

export const PLATFORM_COLOR: Record<ChannelPlatform, string> = {
  EITAA: 'var(--color-orange-500)',
  BALE: 'var(--color-blue-500)',
  RUBIKA: 'var(--color-violet-500)',
  SOROUSH: 'var(--color-green-500)',
  IGAP: 'var(--color-cyan-500)',
  GAP: 'var(--color-yellow-500)',
  APARAT: 'var(--color-red-500)',
  TELEGRAM: 'var(--color-sky-500)',
  WORDPRESS: 'var(--color-slate-500)',
};

export function getPlatformLabel(t: TFunction): Record<ChannelPlatform, string> {
  return {
    EITAA: t('account.profile.platformLabels.eitaa'),
    BALE: t('account.profile.platformLabels.bale'),
    RUBIKA: t('account.profile.platformLabels.rubika'),
    SOROUSH: t('account.profile.platformLabels.soroush'),
    IGAP: t('account.profile.platformLabels.igap'),
    GAP: t('account.profile.platformLabels.gap'),
    APARAT: t('account.profile.platformLabels.aparat'),
    TELEGRAM: t('account.profile.platformLabels.telegram'),
    WORDPRESS: t('account.profile.platformLabels.wordpress'),
  };
}

export function getStatusLabel(t: TFunction): Record<string, string> {
  return {
    ACTIVE: t('account.profile.statusLabels.active'),
    DISCONNECTED: t('account.profile.statusLabels.disconnected'),
    ERROR: t('account.profile.statusLabels.error'),
  };
}

export function getShamsiMonths(t: TFunction): string[] {
  return [
    t('account.profile.shamsiMonths.farvardin'),
    t('account.profile.shamsiMonths.ordibehesht'),
    t('account.profile.shamsiMonths.khordad'),
    t('account.profile.shamsiMonths.tir'),
    t('account.profile.shamsiMonths.mordad'),
    t('account.profile.shamsiMonths.shahrivar'),
    t('account.profile.shamsiMonths.mehr'),
    t('account.profile.shamsiMonths.aban'),
    t('account.profile.shamsiMonths.azar'),
    t('account.profile.shamsiMonths.dey'),
    t('account.profile.shamsiMonths.bahman'),
    t('account.profile.shamsiMonths.esfand'),
  ];
}
