'use client';

import { Card, CardContent } from '@/components/ui/card';
import { Clock } from 'lucide-react';
import { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

interface ComingSoonOverlayProps {
  children: ReactNode;
  title?: string;
  description?: string;
}

export function ComingSoonOverlay({ 
  children, 
  title, 
  description 
}: ComingSoonOverlayProps) {
  const { t } = useTranslation();

  return (
    <div className="relative">
      {/* محتوای اصلی با blur */}
      <div className="pointer-events-none select-none blur-sm opacity-50">
        {children}
      </div>

      {/* Overlay به زودی */}
      <div className="absolute inset-0 flex items-center justify-center">
        <Card className="max-w-sm">
          <CardContent className="flex flex-col items-center gap-4 p-6 text-center">
            <div className="flex items-center justify-center size-16 rounded-full bg-primary/10">
              <Clock className="text-primary" size={32} />
            </div>
            <div className="flex flex-col gap-2 items-center">
              <h3 className="text-xl font-semibold text-mono">
                {title || t('common.coming_soon.title')}
              </h3>
              <p className="text-sm text-muted-foreground">
                {description || t('common.coming_soon.description')}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}