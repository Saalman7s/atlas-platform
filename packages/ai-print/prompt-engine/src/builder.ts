import { ServiceType } from '@aipp/core';
import { artisticStyleTemplate } from './templates/artistic-style';
import { backgroundRemoveTemplate } from './templates/background-remove';
import { clothingChangeTemplate } from './templates/clothing-change';
import { photoRestoreTemplate } from './templates/photo-restore';
import { portraitRetouchTemplate } from './templates/portrait-retouch';
import { posterCreateTemplate } from './templates/poster-create';

const SERVICE_PROMPTS: Record<ServiceType, string> = {
  [ServiceType.PORTRAIT_RETOUCH]: portraitRetouchTemplate,
  [ServiceType.BACKGROUND_REMOVE]: backgroundRemoveTemplate,
  [ServiceType.ARTISTIC_STYLE]: artisticStyleTemplate,
  [ServiceType.PHOTO_RESTORE]: photoRestoreTemplate,
  [ServiceType.CLOTHING_CHANGE]: clothingChangeTemplate,
  [ServiceType.POSTER_CREATE]: posterCreateTemplate,
};

export function buildPrompt(
  services: ServiceType[],
  customPrompt?: string,
  quality: 'draft' | 'standard' | 'premium' = 'standard',
): string {
  const selectedPrompts = services
    .map((service) => SERVICE_PROMPTS[service])
    .filter(Boolean);

  const qualityHint =
    quality === 'premium'
      ? 'High-end print quality, sharp details, color-accurate output.'
      : quality === 'draft'
        ? 'Fast preview quality, keep processing lightweight.'
        : 'Balanced quality for print preview and production.';

  const promptParts = [
    ...selectedPrompts,
    qualityHint,
    customPrompt?.trim() ? `Custom request: ${customPrompt.trim()}` : '',
  ].filter(Boolean);

  return promptParts.join(' ');
}
