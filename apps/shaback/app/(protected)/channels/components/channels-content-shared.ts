import type { TFunction } from 'i18next';
import type { Channel, ChannelPlatform, PostDetailResponse } from '@/types';

// A module-scope object can't call t() reactively, so this is a function
// taking t as a parameter instead — call it inside the component/hook that
// already has it from useTranslation().
export function getPlatformLabels(t: TFunction): Record<ChannelPlatform, string> {
  return {
    EITAA: t('channels.shared.platforms.eitaa'),
    BALE: t('channels.shared.platforms.bale'),
    RUBIKA: t('channels.shared.platforms.rubika'),
    SOROUSH: t('channels.shared.platforms.soroush'),
    IGAP: t('channels.shared.platforms.igap'),
    GAP: t('channels.shared.platforms.gap'),
    APARAT: t('channels.shared.platforms.aparat'),
    TELEGRAM: t('channels.shared.platforms.telegram'),
    WORDPRESS: t('channels.shared.platforms.wordpress'),
  };
}

export const platformLogos: Record<ChannelPlatform, string> = {
  EITAA: 'eitaa.svg',
  BALE: 'bale.svg',
  RUBIKA: 'rubika.svg',
  SOROUSH: 'soroush-plus.svg',
  IGAP: 'igap.svg',
  GAP: 'gap.svg',
  APARAT: 'aparat.svg',
  TELEGRAM: 'telegram.svg',
  WORDPRESS: 'wordpress.svg',
};

export const platformHeaderClass: Record<ChannelPlatform, string> = {
  EITAA: 'from-amber-500/90 to-orange-700/90',
  BALE: 'from-emerald-500/90 to-green-700/90',
  RUBIKA: 'from-fuchsia-500/90 to-purple-700/90',
  SOROUSH: 'from-cyan-500/90 to-blue-600/90',
  IGAP: 'from-teal-500/90 to-emerald-700/90',
  GAP: 'from-indigo-500/90 to-blue-700/90',
  APARAT: 'from-red-500/90 to-rose-700/90',
  TELEGRAM: 'from-sky-500/90 to-blue-700/90',
  WORDPRESS: 'from-slate-500/90 to-zinc-700/90',
};

export function getStatusLabel(channel: Channel, t: TFunction) {
  if (channel.status === 'ERROR') {
    return { variant: 'destructive' as const, label: t('channels.shared.status.error') };
  }
  if (channel.status === 'DISCONNECTED') {
    return { variant: 'secondary' as const, label: t('channels.shared.status.disconnected') };
  }
  if (!channel.is_active) {
    return { variant: 'secondary' as const, label: t('channels.shared.status.inactive') };
  }
  return { variant: 'success' as const, label: t('channels.shared.status.connected') };
}

export const channelIsConnected = (channel: Channel) =>
  channel.is_active && channel.status === 'ACTIVE';

export const formatDate = (value?: string | null) => {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('fa-IR');
};

export const formatDateTime = (value?: string | null) => {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('fa-IR');
};

export const stripHtml = (html: string) =>
  html
    .replace(/<[^>]*>/g, '')
    .replace(/\s+/g, ' ')
    .trim();

export const truncate = (value: string, max = 70) =>
  value.length > max ? `${value.slice(0, max)}...` : value;

export const isImageUrl = (url: string) => /\.(png|jpe?g|webp|gif)(\?.*)?$/i.test(url);

export const getPostPreviewImage = (post: PostDetailResponse) =>
  post.media_urls?.find((url) => isImageUrl(url));
