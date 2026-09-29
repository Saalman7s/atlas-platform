import { RefObject } from 'react';
import { Upload, X } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface AvatarUploadProps {
  t: (key: string) => string;
  fileInputRef: RefObject<HTMLInputElement | null>;
  avatarPreview: string | null;
  onFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onRemove: () => void;
}

export function AvatarUpload({
  t,
  fileInputRef,
  avatarPreview,
  onFileChange,
  onRemove,
}: AvatarUploadProps) {
  return (
    <div className="flex flex-col items-center gap-3">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={onFileChange}
      />
      <div className="relative">
        {avatarPreview ? (
          <div className="relative size-24 rounded-full overflow-hidden border-2 border-primary">
            <img
              src={avatarPreview}
              alt={t('auth.signup.avatarPreviewAlt')}
              className="w-full h-full object-cover"
            />
            <button
              type="button"
              onClick={onRemove}
              className="absolute top-0 right-0 bg-destructive text-destructive-foreground rounded-full p-1 hover:bg-destructive/90"
            >
              <X className="size-3" />
            </button>
          </div>
        ) : (
          <div
            className="size-24 rounded-full bg-muted flex items-center justify-center border-2 border-dashed border-border cursor-pointer hover:border-primary transition-colors"
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload className="size-8 text-muted-foreground" />
          </div>
        )}
      </div>
      <div className="text-center">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => fileInputRef.current?.click()}
        >
          {avatarPreview ? t('auth.signup.changeAvatar') : t('auth.signup.selectAvatar')}
        </Button>
        <p className="text-xs text-muted-foreground mt-1">{t('auth.signup.avatarMaxSize')}</p>
      </div>
    </div>
  );
}
