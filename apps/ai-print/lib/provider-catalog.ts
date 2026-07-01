export type ProviderModel = {
  id: string;
  label: string;
  description?: string;
};

export type ProviderEntry = {
  id: string;
  label: string;
  apiKeyLabel: string;
  apiKeyPlaceholder: string;
  models: ProviderModel[];
};

export const PROVIDER_CATALOG: ProviderEntry[] = [
  {
    id: 'openai',
    label: 'OpenAI',
    apiKeyLabel: 'OpenAI API Key',
    apiKeyPlaceholder: 'sk-...',
    models: [
      { id: 'gpt-image-2',      label: 'GPT Image 2',      description: '$8/$30 — پیشرفته‌ترین' },
      { id: 'gpt-image-1.5',    label: 'GPT Image 1.5',    description: '$8/$40' },
      { id: 'gpt-image-1',      label: 'GPT Image 1',      description: '$10/$40' },
      { id: 'gpt-image-1-mini', label: 'GPT Image 1 Mini', description: '$2/$4 — اقتصادی' },
      { id: 'dall-e-3',         label: 'DALL-E 3',         description: '$0.04 — کلاسیک' },
    ],
  },
  {
    id: 'gemini',
    label: 'Google Gemini',
    apiKeyLabel: 'Google AI API Key',
    apiKeyPlaceholder: 'AIza...',
    models: [
      { id: 'imagen-4.0-ultra-generate-001',  label: 'Imagen 4 Ultra',        description: '$0.06 — بالاترین کیفیت' },
      { id: 'imagen-4.0-generate-001',        label: 'Imagen 4',              description: '$0.04' },
      { id: 'imagen-4.0-fast-generate-001',   label: 'Imagen 4 Fast',         description: '$0.02 — سریع' },
      { id: 'gemini-3-pro-image-preview',     label: 'Gemini 3 Pro Image',    description: '$2/$120' },
      { id: 'gemini-3.1-flash-image-preview', label: 'Gemini 3.1 Flash Image',description: '$0.08' },
      { id: 'gemini-2.5-flash-image',         label: 'Gemini 2.5 Flash Image',description: '$0.04 — اقتصادی' },
    ],
  },
  {
    id: 'gapgpt',
    label: 'GapGPT (دروازه ایرانی)',
    apiKeyLabel: 'GapGPT API Key',
    apiKeyPlaceholder: 'کلید API GapGPT',
    models: [
      { id: 'gapgpt/z-image',                 label: 'Z-Image (GapGPT)',      description: '$0.005 — مدل اختصاصی' },
      // Google via GapGPT
      { id: 'gemini-3-pro-image-preview',     label: 'Gemini 3 Pro Image',    description: 'گوگل — $2/$120' },
      { id: 'imagen-4.0-ultra-generate-001',  label: 'Imagen 4 Ultra',        description: 'گوگل — $0.06' },
      { id: 'imagen-4.0-generate-001',        label: 'Imagen 4',              description: 'گوگل — $0.04' },
      { id: 'imagen-4.0-fast-generate-001',   label: 'Imagen 4 Fast',         description: 'گوگل — $0.02' },
      { id: 'gemini-3.1-flash-image-preview', label: 'Gemini 3.1 Flash Image',description: 'گوگل — $0.08' },
      { id: 'gemini-2.5-flash-image',         label: 'Gemini 2.5 Flash Image',description: 'گوگل — $0.04' },
      // OpenAI via GapGPT
      { id: 'gpt-image-2',                    label: 'GPT Image 2',           description: 'OpenAI — $8/$30' },
      { id: 'gpt-image-1.5',                  label: 'GPT Image 1.5',         description: 'OpenAI — $8/$40' },
      { id: 'gpt-image-1',                    label: 'GPT Image 1',           description: 'OpenAI — $10/$40' },
      { id: 'gpt-image-1-mini',               label: 'GPT Image 1 Mini',      description: 'OpenAI — $2/$4' },
      { id: 'dall-e-3',                        label: 'DALL-E 3',              description: 'OpenAI — $0.04' },
    ],
  },
  {
    id: 'deepseek',
    label: 'DeepSeek',
    apiKeyLabel: 'DeepSeek API Key',
    apiKeyPlaceholder: 'sk-...',
    models: [
      { id: 'deepseek-ai/Janus-Pro-7B', label: 'Janus Pro 7B', description: 'مدل تصویری DeepSeek' },
    ],
  },
  {
    id: 'stability',
    label: 'Stability AI',
    apiKeyLabel: 'Stability AI API Key',
    apiKeyPlaceholder: 'sk-...',
    models: [
      { id: 'stable-image-ultra',          label: 'Stable Image Ultra',   description: 'بالاترین کیفیت' },
      { id: 'stable-image-core',           label: 'Stable Image Core',    description: 'متوازن' },
      { id: 'stable-diffusion-3-5-large',  label: 'SD 3.5 Large',         description: 'نسل ۳' },
      { id: 'stable-diffusion-3-5-medium', label: 'SD 3.5 Medium',        description: 'اقتصادی' },
    ],
  },
];

export function getProviderEntry(id: string): ProviderEntry | undefined {
  return PROVIDER_CATALOG.find((p) => p.id === id);
}
