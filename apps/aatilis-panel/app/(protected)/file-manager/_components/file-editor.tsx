'use client';

import { Save } from 'lucide-react';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { CodeEditor } from '@/components/file-manager/code-editor';
import type { FileEntry } from '@/hooks/useFileManager';

const LANG_MAP: Record<string, string> = {
  php: 'php', js: 'javascript', ts: 'typescript',
  jsx: 'javascript', tsx: 'typescript', json: 'json',
  css: 'css', scss: 'scss', html: 'html', md: 'markdown',
  yml: 'yaml', yaml: 'yaml', sh: 'shell', txt: 'plaintext',
  log: 'plaintext', xml: 'xml', env: 'shell',
};

function getLanguage(filePath: string): string {
  const ext = filePath.split('.').pop()?.toLowerCase() ?? '';
  return LANG_MAP[ext] ?? 'plaintext';
}

interface FileEditorDialogProps {
  open:          boolean;
  filePath:      string | null;
  baseDir:       string | null;
  content:       string;
  isLoading:     boolean;
  isSaving:      boolean;
  selectedEntry: FileEntry | null;
  onChange:      (value: string) => void;
  onSave:        () => void;
  onClose:       () => void;
}

export function FileEditorDialog({
  open, filePath, baseDir, content, isLoading, isSaving, selectedEntry,
  onChange, onSave, onClose,
}: FileEditorDialogProps) {
  const WWWROOT = '/www/wwwroot';
  const displayPath = (() => {
    if (!filePath) return '';
    const wwwBase = WWWROOT + '/';
    if (filePath.startsWith(wwwBase)) return filePath.slice(wwwBase.length);
    if (baseDir) return filePath.replace(baseDir.endsWith('/') ? baseDir : baseDir + '/', '');
    return filePath;
  })();
  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) onClose(); }}>
      <DialogContent
        className="max-w-5xl w-full h-[90vh] flex flex-col gap-0 p-0 overflow-hidden"
        showCloseButton={false}
      >
        <DialogHeader className="flex flex-row items-center justify-between px-4 py-3 border-b shrink-0 mb-0 space-y-0">
          <div className="flex items-center gap-3 min-w-0">
            <DialogTitle className="text-sm font-medium truncate" dir="ltr">
              {displayPath}
            </DialogTitle>
            {selectedEntry && (
              <div className="flex items-center gap-1.5 shrink-0">
                <Badge variant="outline" className="text-xs">
                  {selectedEntry.permissions}
                </Badge>
                <Badge variant="secondary" className="text-xs">
                  {selectedEntry.type === 'directory' ? 'پوشه' : 'فایل'}
                </Badge>
              </div>
            )}
          </div>
          <div className="flex items-center gap-2 shrink-0 mr-4">
            <Button
              size="sm"
              onClick={onSave}
              disabled={!filePath || isSaving}
              className="gap-1.5"
            >
              <Save className="w-3.5 h-3.5" />
              {isSaving ? 'در حال ذخیره...' : 'ذخیره'}
            </Button>
            <Button size="sm" variant="ghost" className="h-8 w-8 p-0" onClick={onClose}>
              ✕
            </Button>
          </div>
        </DialogHeader>

        <div className="flex-1 min-h-0 p-3 h-full">
          {isLoading ? (
            <div className="h-full flex items-center justify-center text-sm text-muted-foreground">
              در حال بارگذاری فایل...
            </div>
          ) : !filePath ? null : (
            <div className="h-full w-full rounded-md overflow-hidden border">
              <CodeEditor
                value={content}
                language={getLanguage(filePath)}
                onChange={onChange}
              />
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
