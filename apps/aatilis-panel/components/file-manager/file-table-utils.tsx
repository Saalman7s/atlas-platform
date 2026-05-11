import { ArrowDown, ArrowUp } from 'lucide-react';
import type { FileEntry } from '@/hooks/useFileManager';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

export function formatBytes(bytes: number): string {
  if (bytes === 0) return '۰ بایت';
  const k = 1024;
  const sizes = ['بایت', 'KB', 'MB', 'GB', 'TB'];
  const index = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, index)).toFixed(1))} ${sizes[index]}`;
}

export function formatDate(value: string) {
  try {
    return new Intl.DateTimeFormat('fa-IR', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(value));
  } catch {
    return value;
  }
}

export function FileTypeBadge({ type }: { type: FileEntry['type'] }) {
  if (type === 'directory') {
    return <Badge variant="secondary" size="sm">پوشه</Badge>;
  }
  if (type === 'symlink') {
    return <Badge variant="warning" size="sm">پیوند</Badge>;
  }
  if (type === 'file') {
    return <Badge variant="outline" size="sm">فایل</Badge>;
  }
  return <Badge variant="outline" size="sm">ناشناخته</Badge>;
}

export function SortButton({
  active,
  order,
  label,
  onClick,
}: {
  active: boolean;
  order: 'asc' | 'desc';
  label: string;
  onClick: () => void;
}) {
  return (
    <Button variant="ghost" size="sm" className="h-8 gap-1 px-2" onClick={onClick}>
      <span className="font-medium">{label}</span>
      {active ? (
        order === 'asc' ? <ArrowUp className="w-3 h-3" /> : <ArrowDown className="w-3 h-3" />
      ) : (
        <ArrowDown className="w-3 h-3 opacity-40" />
      )}
    </Button>
  );
}
