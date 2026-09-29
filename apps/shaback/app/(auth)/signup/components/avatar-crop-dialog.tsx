import { RefObject } from 'react';
import { Button } from '@/components/ui/button';

interface AvatarCropDialogProps {
  t: (key: string) => string;
  srcDataUrl: string;
  imgRef: RefObject<HTMLImageElement | null>;
  cropBox: { x: number; y: number; size: number };
  onImgLoad: (e: React.SyntheticEvent<HTMLImageElement>) => void;
  onMouseDown: (e: React.MouseEvent) => void;
  onConfirm: () => void;
  onCancel: () => void;
}

export function AvatarCropDialog({
  t,
  srcDataUrl,
  imgRef,
  cropBox,
  onImgLoad,
  onMouseDown,
  onConfirm,
  onCancel,
}: AvatarCropDialogProps) {
  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
      <div className="bg-card rounded-lg p-6 max-w-2xl w-full">
        <h3 className="text-lg font-semibold mb-4">{t('auth.signup.cropTitle')}</h3>
        <div className="relative inline-block max-w-full">
          <img
            ref={imgRef}
            src={srcDataUrl}
            alt="crop"
            onLoad={onImgLoad}
            className="max-w-full max-h-96 select-none"
            draggable={false}
          />
          <div
            className="absolute border-2 border-primary cursor-move"
            style={{
              left: cropBox.x,
              top: cropBox.y,
              width: cropBox.size,
              height: cropBox.size,
              boxShadow: '0 0 0 9999px rgba(0,0,0,0.5)',
            }}
            onMouseDown={onMouseDown}
          />
        </div>
        <div className="flex gap-2 mt-4">
          <Button onClick={onConfirm}>{t('auth.signup.cropConfirm')}</Button>
          <Button variant="outline" onClick={onCancel}>
            {t('auth.signup.cropCancel')}
          </Button>
        </div>
      </div>
    </div>
  );
}
