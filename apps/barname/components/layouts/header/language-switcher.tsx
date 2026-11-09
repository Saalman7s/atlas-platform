// Source: vendor/metronic/metronic-tailwind-react-demos/components/layouts/header/language-switcher.tsx
// (مسیر مصرف: apps/etebar/components/layouts/header/language-switcher.tsx)
//
// تفاوت با نسخه‌ی etebar: پرچم با `<img src={lang.flag}>` رندر می‌شود، نه
// `<span>{lang.flag}</span>`. `flag` در هر سه جا (این اپ، etebar و خودِ upstream) یک
// **مسیر svg** است، پس نسخه‌ی etebar متنِ «/media/flags/iran.svg» را چاپ می‌کند. معیار
// `vendor/metronic/.../components/examples/i18n-example.tsx:104` است (قانون ۱۱).
'use client';

import { useLanguage } from '@/providers/i18n-provider';
import { I18N_LANGUAGES } from '@/i18n/config';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@atlas/ui';
import { Button } from '@atlas/ui';
import { KeenIcon } from '@atlas/ui';

export function LanguageSwitcher() {
  const { language, changeLanguage } = useLanguage();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" mode="icon" className="relative">
          <span className="text-sm font-medium">{language.shortName}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        {I18N_LANGUAGES.map((lang) => (
          <DropdownMenuItem
            key={lang.code}
            onClick={() => changeLanguage(lang.code)}
            className="flex items-center gap-3"
          >
            <img src={lang.flag} alt={lang.name} className="size-4 rounded-full" />
            <span className="flex-1">{lang.name}</span>
            {language.code === lang.code && (
              <KeenIcon icon="check" className="text-primary" />
            )}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
