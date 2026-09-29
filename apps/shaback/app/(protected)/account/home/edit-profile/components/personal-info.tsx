'use client';

import { useCallback, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Check, SquarePen } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableRow } from '@/components/ui/table';
import { api } from '@/lib/axios';
import { useAuthStore } from '@/store/authStore';

// ─── Avatar upload with square crop ───────────────────────────────────────────

function AvatarWithCrop() {
  const { t } = useTranslation();
  const { user, bumpAvatarVersion } = useAuthStore();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);

  const [cropOpen, setCropOpen] = useState(false);
  const [srcDataUrl, setSrcDataUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [cropBox, setCropBox] = useState({ x: 0, y: 0, size: 150 });
  const dragStart = useRef<{ mx: number; my: number; ox: number; oy: number } | null>(null);

  const currentAvatar =
    user?.avatar_url ||
    `${process.env.NEXT_PUBLIC_STORAGE_URL || ''}/media/avatars/blank.png`;

  const [avatarVersion, setAvatarVersion] = useState(1);
  const avatarDisplayUrl = currentAvatar.includes('?')
    ? `${currentAvatar}&v=${avatarVersion}`
    : `${currentAvatar}?v=${avatarVersion}`;

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      setSrcDataUrl(ev.target?.result as string);
      setCropOpen(true);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  }

  const onImgLoad = useCallback((e: React.SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    imgRef.current = img;
    const size = Math.min(img.clientWidth, img.clientHeight);
    const x = (img.clientWidth - size) / 2;
    const y = (img.clientHeight - size) / 2;
    setCropBox({ x, y, size });
  }, []);

  function onMouseDown(e: React.MouseEvent) {
    e.preventDefault();
    dragStart.current = { mx: e.clientX, my: e.clientY, ox: cropBox.x, oy: cropBox.y };
    window.addEventListener('mousemove', onMouseMove as any);
    window.addEventListener('mouseup', onMouseUp);
  }

  function onMouseMove(e: MouseEvent) {
    if (!dragStart.current || !imgRef.current) return;
    const img = imgRef.current;
    const dx = e.clientX - dragStart.current.mx;
    const dy = e.clientY - dragStart.current.my;
    let nx = dragStart.current.ox + dx;
    let ny = dragStart.current.oy + dy;
    nx = Math.max(0, Math.min(nx, img.clientWidth - cropBox.size));
    ny = Math.max(0, Math.min(ny, img.clientHeight - cropBox.size));
    setCropBox((prev) => ({ ...prev, x: nx, y: ny }));
  }

  function onMouseUp() {
    dragStart.current = null;
    window.removeEventListener('mousemove', onMouseMove as any);
    window.removeEventListener('mouseup', onMouseUp);
  }

  async function handleCropAndUpload() {
    if (!imgRef.current || !srcDataUrl) return;
    const img = imgRef.current;
    const scaleX = img.naturalWidth / img.clientWidth;
    const scaleY = img.naturalHeight / img.clientHeight;

    const canvas = canvasRef.current!;
    canvas.width = 300;
    canvas.height = 300;
    const ctx = canvas.getContext('2d')!;

    const naturalImage = new window.Image();
    naturalImage.src = srcDataUrl;
    await new Promise((res) => { naturalImage.onload = res; });

    ctx.drawImage(
      naturalImage,
      cropBox.x * scaleX,
      cropBox.y * scaleY,
      cropBox.size * scaleX,
      cropBox.size * scaleY,
      0,
      0,
      300,
      300,
    );

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/jpeg', 0.92),
    );
    if (!blob) {
      toast.error(t('account.editProfile.personalInfo.imageProcessError'));
      return;
    }
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', blob, 'avatar.jpg');
      const { data } = await api.post('/api/v1/account/avatar', formData);
      const newAvatarUrl: string = data.avatar_url;
      const stored = localStorage.getItem('user');
      if (stored) {
        const parsed = JSON.parse(stored);
        parsed.avatar_url = newAvatarUrl;
        localStorage.setItem('user', JSON.stringify(parsed));
      }
      useAuthStore.setState((s) => ({
        user: s.user ? { ...s.user, avatar_url: newAvatarUrl } : s.user,
      }));
      bumpAvatarVersion();
      setAvatarVersion((v) => v + 1);
      setCropOpen(false);
      setSrcDataUrl(null);
      toast.success(t('account.editProfile.personalInfo.avatarUploadSuccess'));
    } catch (err: any) {
      const msg = err?.response?.data?.detail || t('account.editProfile.personalInfo.avatarUploadError');
      toast.error(msg);
    } finally {
      setUploading(false);
    }
  }

  return (
    <>
      <canvas ref={canvasRef} className="hidden" />
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleFileChange}
      />
      <div
        className="size-16 rounded-full border-2 border-primary overflow-hidden cursor-pointer relative"
        onClick={() => fileInputRef.current?.click()}
        title={t('account.editProfile.personalInfo.avatarTooltip')}
      >
        <img src={avatarDisplayUrl} alt="avatar" className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-black/30 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity">
          <SquarePen size={18} className="text-white" />
        </div>
      </div>

      <Dialog open={cropOpen} onOpenChange={setCropOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{t('account.editProfile.personalInfo.cropTitle')}</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            {t('account.editProfile.personalInfo.cropHint')}
          </p>
          {srcDataUrl && (
            <div className="relative inline-block select-none overflow-hidden rounded-md max-h-80 max-w-full mx-auto">
              <img
                src={srcDataUrl}
                alt="crop-src"
                className="block max-h-80 max-w-full"
                onLoad={onImgLoad}
                draggable={false}
              />
              <div className="absolute inset-0 bg-black/50 pointer-events-none" />
              <div
                className="absolute border-2 border-white cursor-move"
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
          )}
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setCropOpen(false);
                setSrcDataUrl(null);
              }}
            >
              {t('account.editProfile.personalInfo.cropCancel')}
            </Button>
            <Button onClick={handleCropAndUpload} disabled={uploading}>
              {uploading ? t('account.editProfile.personalInfo.cropUploading') : t('account.editProfile.personalInfo.cropSave')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

// ─── Inline editable field ────────────────────────────────────────────────────

interface EditableRowProps {
  label: string;
  value: string;
  fieldKey: 'first_name' | 'last_name' | 'email';
  onSave: (key: 'first_name' | 'last_name' | 'email', val: string) => Promise<void>;
}

function EditableRow({ label, value, fieldKey, onSave }: EditableRowProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const [saving, setSaving] = useState(false);

  async function handleSave() {
    setSaving(true);
    try {
      await onSave(fieldKey, draft);
      setEditing(false);
    } finally {
      setSaving(false);
    }
  }

  return (
    <TableRow>
      <TableCell className="py-3 text-secondary-foreground font-normal min-w-28">{label}</TableCell>
      <TableCell className="py-3 font-normal text-sm">
        {editing ? (
          <Input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            className="h-8 text-sm"
            autoFocus
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleSave();
              if (e.key === 'Escape') setEditing(false);
            }}
          />
        ) : (
          <span className="text-foreground">{value || '—'}</span>
        )}
      </TableCell>
      <TableCell className="py-3 text-center">
        {editing ? (
          <Button variant="ghost" mode="icon" onClick={handleSave} disabled={saving}>
            <Check size={16} className="text-green-500" />
          </Button>
        ) : (
          <Button
            variant="ghost"
            mode="icon"
            onClick={() => {
              setDraft(value);
              setEditing(true);
            }}
          >
            <SquarePen size={16} className="text-blue-500" />
          </Button>
        )}
      </TableCell>
    </TableRow>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

const PersonalInfo = () => {
  const { t } = useTranslation();
  const { user } = useAuthStore();

  async function handleFieldSave(key: 'first_name' | 'last_name' | 'email', val: string) {
    try {
      const { data } = await api.put('/api/v1/account/profile', { [key]: val });
      const stored = localStorage.getItem('user');
      if (stored) {
        const parsed = JSON.parse(stored);
        parsed[key] = val;
        if (data.full_name) parsed.full_name = data.full_name;
        localStorage.setItem('user', JSON.stringify(parsed));
      }
      useAuthStore.setState((s) => ({
        user: s.user
          ? { ...s.user, [key]: val, ...(data.full_name ? { full_name: data.full_name } : {}) }
          : s.user,
      }));
      toast.success(t('account.editProfile.personalInfo.saveSuccess'));
    } catch {
      toast.error(t('account.editProfile.personalInfo.saveError'));
      throw new Error('save failed');
    }
  }

  return (
    <Card className="min-w-full">
      <CardHeader>
        <CardTitle>{t('account.editProfile.personalInfo.title')}</CardTitle>
      </CardHeader>
      <CardContent className="kt-scrollable-x-auto pb-3 p-0">
        <Table className="align-middle text-sm text-muted-foreground">
          <TableBody>
            <TableRow>
              <TableCell className="py-2 min-w-28 text-secondary-foreground font-normal">
                {t('account.editProfile.personalInfo.avatar')}
              </TableCell>
              <TableCell className="py-2 text-muted-foreground font-normal min-w-32 text-sm">
                {t('account.editProfile.personalInfo.avatarHint')}
              </TableCell>
              <TableCell className="py-2 text-center">
                <div className="flex justify-center items-center">
                  <AvatarWithCrop />
                </div>
              </TableCell>
            </TableRow>
            <EditableRow
              label={t('account.editProfile.personalInfo.firstName')}
              value={user?.first_name || ''}
              fieldKey="first_name"
              onSave={handleFieldSave}
            />
            <EditableRow
              label={t('account.editProfile.personalInfo.lastName')}
              value={user?.last_name || ''}
              fieldKey="last_name"
              onSave={handleFieldSave}
            />
            <TableRow>
              <TableCell className="py-3 text-secondary-foreground font-normal">
                {t('account.editProfile.personalInfo.status')}
              </TableCell>
              <TableCell className="py-3">
                <Badge variant={user?.is_active ? 'success' : 'destructive'}>
                  {user?.is_active
                    ? t('account.editProfile.personalInfo.statusActive')
                    : t('account.editProfile.personalInfo.statusInactive')}
                </Badge>
              </TableCell>
              <TableCell className="py-3 text-center" />
            </TableRow>
            <TableRow>
              <TableCell className="py-3 text-secondary-foreground font-normal">
                {t('account.editProfile.personalInfo.phone')}
              </TableCell>
              <TableCell className="py-3 text-secondary-foreground text-sm font-normal">
                {user?.phone || '—'}
              </TableCell>
              <TableCell className="py-3 text-center">
                <span className="text-xs text-muted-foreground">
                  {t('account.editProfile.personalInfo.phoneHint')}
                </span>
              </TableCell>
            </TableRow>
            <EditableRow
              label={t('account.editProfile.personalInfo.email')}
              value={user?.email || ''}
              fieldKey="email"
              onSave={handleFieldSave}
            />
            <TableRow>
              <TableCell className="py-3">{t('account.editProfile.personalInfo.joinedAt')}</TableCell>
              <TableCell className="py-3 text-secondary-foreground text-sm font-normal">
                {user?.created_at
                  ? new Date(user.created_at).toLocaleDateString('fa-IR')
                  : '—'}
              </TableCell>
              <TableCell className="py-3 text-center" />
            </TableRow>
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
};

export { PersonalInfo };
