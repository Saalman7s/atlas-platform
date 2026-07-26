'use client';

import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@atlas/ui';
import { Button } from '@atlas/ui';
import { Input } from '@atlas/ui';
import { Label } from '@atlas/ui';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@atlas/ui';
import { Checkbox } from '@atlas/ui';

// ─── Rename Dialog ────────────────────────────────────────────────────────────

interface RenameDialogProps {
  open: boolean;
  currentName: string;
  onClose: () => void;
  onConfirm: (newName: string) => void;
}

export function RenameDialog({ open, currentName, onClose, onConfirm }: RenameDialogProps) {
  const [value, setValue] = useState(currentName);

  // useState فقط روی mount اول مقدار می‌گیرد؛ چون این دیالوگ‌ها همیشه mounted
  // هستند (فقط `open` عوض می‌شود، نه mount/unmount)، باید هر بار که `open`
  // واقعاً از بیرون true می‌شود دوباره از currentName سینک شود — onOpenChange
  // برای این کافی نیست چون فقط برای تعامل‌های داخلی Radix صدا زده می‌شود،
  // نه وقتی parent خودش prop `open` را true می‌کند.
  const [prevOpen, setPrevOpen] = useState(open);
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) setValue(currentName);
  }

  const handleOpen = (isOpen: boolean) => {
    if (!isOpen) onClose();
  };

  return (
    <Dialog open={open} onOpenChange={handleOpen}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>تغییر نام</DialogTitle>
        </DialogHeader>
        <div className="space-y-2">
          <Label>نام جدید</Label>
          <Input
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && value.trim() && onConfirm(value.trim())}
            autoFocus
            dir="ltr"
          />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>انصراف</Button>
          <Button onClick={() => value.trim() && onConfirm(value.trim())} disabled={!value.trim()}>
            تأیید
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── New Folder Dialog ────────────────────────────────────────────────────────

interface NewFolderDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: (name: string) => void;
}

export function NewFolderDialog({ open, onClose, onConfirm }: NewFolderDialogProps) {
  const [value, setValue] = useState('');

  const [prevOpen, setPrevOpen] = useState(open);
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) setValue('');
  }

  const handleOpen = (isOpen: boolean) => {
    if (!isOpen) onClose();
  };

  return (
    <Dialog open={open} onOpenChange={handleOpen}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>پوشه جدید</DialogTitle>
        </DialogHeader>
        <div className="space-y-2">
          <Label>نام پوشه</Label>
          <Input
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && value.trim() && onConfirm(value.trim())}
            placeholder="new-folder"
            autoFocus
            dir="ltr"
          />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>انصراف</Button>
          <Button onClick={() => value.trim() && onConfirm(value.trim())} disabled={!value.trim()}>
            ساختن
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── New File Dialog ──────────────────────────────────────────────────────────

interface NewFileDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: (name: string) => void;
}

export function NewFileDialog({ open, onClose, onConfirm }: NewFileDialogProps) {
  const [value, setValue] = useState('');

  const [prevOpen, setPrevOpen] = useState(open);
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) setValue('');
  }

  const handleOpen = (isOpen: boolean) => {
    if (!isOpen) onClose();
  };

  return (
    <Dialog open={open} onOpenChange={handleOpen}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>فایل جدید</DialogTitle>
        </DialogHeader>
        <div className="space-y-2">
          <Label>نام فایل</Label>
          <Input
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && value.trim() && onConfirm(value.trim())}
            placeholder="index.php"
            autoFocus
            dir="ltr"
          />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>انصراف</Button>
          <Button onClick={() => value.trim() && onConfirm(value.trim())} disabled={!value.trim()}>
            ساختن
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── Chmod Dialog ─────────────────────────────────────────────────────────────

interface ChmodDialogProps {
  open: boolean;
  currentMode: string;
  entryName: string;
  isDirectory: boolean;
  onClose: () => void;
  onConfirm: (mode: string, recursive: boolean) => void;
}

export function ChmodDialog({
  open,
  currentMode,
  entryName,
  isDirectory,
  onClose,
  onConfirm,
}: ChmodDialogProps) {
  const [mode, setMode] = useState(currentMode || '644');
  const [recursive, setRecursive] = useState(false);

  const [prevOpen, setPrevOpen] = useState(open);
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) {
      setMode(currentMode || '644');
      setRecursive(false);
    }
  }

  const handleOpen = (isOpen: boolean) => {
    if (!isOpen) onClose();
  };

  const presets = isDirectory
    ? [
        { label: '755 (rwxr-xr-x)', value: '755' },
        { label: '775 (rwxrwxr-x)', value: '775' },
        { label: '777 (rwxrwxrwx)', value: '777' },
        { label: '750 (rwxr-x---)', value: '750' },
      ]
    : [
        { label: '644 (rw-r--r--)', value: '644' },
        { label: '664 (rw-rw-r--)', value: '664' },
        { label: '600 (rw-------)', value: '600' },
        { label: '755 (rwxr-xr-x)', value: '755' },
      ];

  return (
    <Dialog open={open} onOpenChange={handleOpen}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>تغییر مجوز — {entryName}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>پیش‌تنظیم‌ها</Label>
            <Select value={mode} onValueChange={setMode}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {presets.map((p) => (
                  <SelectItem key={p.value} value={p.value}>
                    {p.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>مقدار اکتال دستی</Label>
            <Input
              value={mode}
              onChange={(e) => setMode(e.target.value)}
              maxLength={4}
              placeholder="755"
              dir="ltr"
              className="font-mono"
            />
          </div>
          {isDirectory && (
            <div className="flex items-center gap-2">
              <Checkbox
                id="chmod-recursive"
                checked={recursive}
                onCheckedChange={(v) => setRecursive(Boolean(v))}
              />
              <Label htmlFor="chmod-recursive" className="cursor-pointer">
                اعمال به تمام زیرپوشه‌ها و فایل‌ها
              </Label>
            </div>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>انصراف</Button>
          <Button onClick={() => mode.trim() && onConfirm(mode.trim(), recursive)} disabled={!mode.trim()}>
            اعمال
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── Compress Dialog ──────────────────────────────────────────────────────────

interface CompressDialogProps {
  open: boolean;
  selectedCount: number;
  currentPath: string;
  onClose: () => void;
  onConfirm: (destinationPath: string, format: string) => void;
}

export function CompressDialog({
  open,
  selectedCount,
  currentPath,
  onClose,
  onConfirm,
}: CompressDialogProps) {
  const [name, setName] = useState('archive');
  const [format, setFormat] = useState('tar.gz');

  const [prevOpen, setPrevOpen] = useState(open);
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) {
      setName('archive');
      setFormat('tar.gz');
    }
  }

  const handleOpen = (isOpen: boolean) => {
    if (!isOpen) onClose();
  };

  const destinationPath =
    currentPath === '/'
      ? `/${name}.${format}`
      : `${currentPath}/${name}.${format}`;

  return (
    <Dialog open={open} onOpenChange={handleOpen}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>فشرده‌سازی {selectedCount} مورد</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>نام آرشیو</Label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="archive"
              dir="ltr"
            />
          </div>
          <div className="space-y-2">
            <Label>فرمت</Label>
            <Select value={format} onValueChange={setFormat}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="tar.gz">tar.gz (پیشنهادی)</SelectItem>
                <SelectItem value="zip">zip</SelectItem>
                <SelectItem value="tar.bz2">tar.bz2</SelectItem>
                <SelectItem value="tar">tar</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <p className="text-xs text-muted-foreground" dir="ltr">
            مسیر خروجی: {destinationPath}
          </p>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>انصراف</Button>
          <Button
            onClick={() => name.trim() && onConfirm(destinationPath, format)}
            disabled={!name.trim()}
          >
            فشرده‌سازی
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── Delete Confirm Dialog ────────────────────────────────────────────────────

interface DeleteConfirmDialogProps {
  open: boolean;
  entryName: string;
  count?: number;
  onClose: () => void;
  onConfirm: () => void;
}

export function DeleteConfirmDialog({
  open,
  entryName,
  count,
  onClose,
  onConfirm,
}: DeleteConfirmDialogProps) {
  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>تأیید حذف</DialogTitle>
        </DialogHeader>
        <p className="text-sm text-muted-foreground">
          {count && count > 1
            ? `آیا مطمئنید که می‌خواهید ${count} مورد را حذف کنید؟`
            : `آیا مطمئنید که می‌خواهید "${entryName}" را حذف کنید؟`}
        </p>
        <p className="text-xs text-destructive">این عملیات قابل بازگشت نیست.</p>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>انصراف</Button>
          <Button variant="destructive" onClick={onConfirm}>حذف</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}


interface PathActionDialogProps {
  open: boolean;
  title: string;
  description: string;
  defaultPath: string;
  confirmLabel: string;
  onClose: () => void;
  onConfirm: (destinationPath: string) => void;
}

export function PathActionDialog({
  open,
  title,
  description,
  defaultPath,
  confirmLabel,
  onClose,
  onConfirm,
}: PathActionDialogProps) {
  const [destinationPath, setDestinationPath] = useState(defaultPath);

  const [prevOpen, setPrevOpen] = useState(open);
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) setDestinationPath(defaultPath);
  }

  const handleOpen = (isOpen: boolean) => {
    if (!isOpen) onClose();
  };

  return (
    <Dialog open={open} onOpenChange={handleOpen}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <p className="text-sm text-muted-foreground">{description}</p>
          <div className="space-y-2">
            <Label>پوشه‌ی مقصد</Label>
            <Input
              value={destinationPath}
              onChange={(e) => setDestinationPath(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && destinationPath.trim() && onConfirm(destinationPath.trim())}
              placeholder="/www/wwwroot/example.com/backup"
              autoFocus
              dir="ltr"
              className="font-mono"
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>انصراف</Button>
          <Button onClick={() => destinationPath.trim() && onConfirm(destinationPath.trim())} disabled={!destinationPath.trim()}>
            {confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── Extract Dialog ───────────────────────────────────────────────────────────

interface ExtractDialogProps {
  open: boolean;
  archivePath: string;
  onClose: () => void;
  onConfirm: (destinationPath: string) => void;
}

export function ExtractDialog({ open, archivePath, onClose, onConfirm }: ExtractDialogProps) {
  const defaultDest = archivePath
    ? archivePath.replace(/\.(tar\.gz|tar\.bz2|tar|zip|tgz|tbz2)$/i, '')
    : '';
  const [dest, setDest] = useState(defaultDest);

  const [prevOpen, setPrevOpen] = useState(open);
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) setDest(archivePath.replace(/\.(tar\.gz|tar\.bz2|tar|zip|tgz|tbz2)$/i, ''));
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>استخراج آرشیو</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <p className="text-xs text-muted-foreground font-mono" dir="ltr">{archivePath}</p>
          <div className="space-y-2">
            <Label>مسیر خروجی</Label>
            <Input
              value={dest}
              onChange={(e) => setDest(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && dest.trim() && onConfirm(dest.trim())}
              autoFocus
              dir="ltr"
              className="font-mono"
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>انصراف</Button>
          <Button onClick={() => dest.trim() && onConfirm(dest.trim())} disabled={!dest.trim()}>
            استخراج
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
