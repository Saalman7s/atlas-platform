'use client';

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';

interface IImageContainerProps {
  src: string;
  alt: string;
  aspectRatio?: 'square' | 'video' | '4/3' | '3/4' | '6/4';
  className?: string;
}

const aspectRatios = {
  square: 'aspect-square',
  video: 'aspect-video',
  '4/3': 'aspect-[4/3]',
  '3/4': 'aspect-[3/4]',
  '6/4': 'aspect-[6/4]',
};

const ImageContainer = ({
  src,
  alt,
  aspectRatio = '6/4',
  className,
}: IImageContainerProps) => {
  const { t } = useTranslation();
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);

  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-lg bg-[#6ba587]',
        aspectRatios[aspectRatio],
        className,
      )}
    >
      {/* پترن بک‌گراند با opacity 20% */}
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: `url('/media/ui/social-background.png')`,
          backgroundRepeat: 'repeat',
          opacity: 0.2,
        }}
      />

      {/* تصویر پست */}
      <img
        src={src}
        alt={alt}
        className={cn(
          'absolute inset-0 z-10 object-contain w-full h-full transition-opacity',
          isLoading ? 'opacity-0' : 'opacity-100',
        )}
        onLoad={() => setIsLoading(false)}
        onError={() => {
          setIsLoading(false);
          setHasError(true);
        }}
      />

      {/* loading indicator */}
      {isLoading && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/10">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white" />
        </div>
      )}

      {/* error fallback */}
      {hasError && (
        <div className="absolute inset-0 z-20 flex items-center justify-center">
          <span className="text-sm text-white/80">{t('posts.imageLoadError')}</span>
        </div>
      )}
    </div>
  );
};

export { ImageContainer };
