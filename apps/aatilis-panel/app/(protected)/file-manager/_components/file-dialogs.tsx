// src/app/(protected)/dashboard/file-manager/_components/file-dialogs.tsx

'use client';

import {
  RenameDialog, NewFolderDialog, NewFileDialog,
  ChmodDialog, CompressDialog, ExtractDialog, DeleteConfirmDialog, PathActionDialog,
} from '@/components/file-manager/file-dialogs';
import { FileEditorDialog } from './file-editor';
import type { FileEntry } from '@/hooks/useFileManager';
import type { useDialogState } from './use-dialog-state';

function childPath(parent: string, name: string) {
  return parent === '/' ? `/${name}` : `${parent}/${name}`;
}
function siblingPath(current: string, name: string) {
  return current === '/' ? `/${name}` : `${current}/${name}`;
}

interface FileDialogsProps {
  dialogs:          ReturnType<typeof useDialogState>;
  currentPath:      string;
  baseDir:          string | null;
  selectedPaths:    Set<string>;
  selectedFilePath: string | null;
  entries:          FileEntry[];
  // actions
  onRename:         (from: string, to: string) => Promise<void>;
  onCreateFile:     (path: string, content: string) => Promise<void>;
  onCreateDir:      (path: string) => Promise<void>;
  onChmod:          (path: string, mode: string, recursive: boolean) => Promise<void>;
  onCompress:       (paths: string[], dest: string, format: string) => Promise<void>;
  onExtract:        (archivePath: string, dest: string) => Promise<void>;
  onCopy:           (from: string, to: string) => Promise<void>;
  onMove:           (from: string, to: string) => Promise<void>;
  onDelete:         (path: string, recursive: boolean) => Promise<void>;
  onBulkDelete:     (paths: string[]) => Promise<void>;
  onOpenFile:       (path: string) => Promise<void>;
  onFileClosed:     () => void;
  onSelectionClear: () => void;
  // editor actions
  onEditorSave:     () => Promise<void>;
  onEditorChange:   (content: string) => void;
}

export function FileDialogs({
  dialogs, currentPath, baseDir, selectedPaths, selectedFilePath, entries,
  onRename, onCreateFile, onCreateDir, onChmod, onCompress, onExtract,
  onCopy, onMove, onDelete, onBulkDelete, onOpenFile, onFileClosed,
  onSelectionClear, onEditorSave, onEditorChange,
}: FileDialogsProps) {
  const {
    renameState,     closeRename,
    newFolderOpen,   setNewFolderOpen,
    newFileOpen,     setNewFileOpen,
    chmodState,      closeChmod,
    compressOpen,    setCompressOpen,
    extractState,    closeExtract,
    pathActionState, closePathAction,
    deleteState,     closeDelete,
    editorState,     closeEditor,
  } = dialogs;

  const selectedEntry = entries.find(
    (e) => e.path === editorState.filePath
  ) ?? null;

  return (
    <>
      {/* ── Rename ── */}
      <RenameDialog
        open={renameState.open}
        currentName={renameState.name}
        onClose={closeRename}
        onConfirm={async (newName) => {
          const parent = renameState.path.split('/').slice(0, -1).join('/') || '/';
          await onRename(renameState.path, siblingPath(parent, newName));
          closeRename();
        }}
      />

      {/* ── New Folder ── */}
      <NewFolderDialog
        open={newFolderOpen}
        onClose={() => setNewFolderOpen(false)}
        onConfirm={async (name) => {
          await onCreateDir(childPath(currentPath, name));
          setNewFolderOpen(false);
        }}
      />

      {/* ── New File ── */}
      <NewFileDialog
        open={newFileOpen}
        onClose={() => setNewFileOpen(false)}
        onConfirm={async (name) => {
          const p = childPath(currentPath, name);
          await onCreateFile(p, '');
          setNewFileOpen(false);
          await onOpenFile(p);
        }}
      />

      {/* ── Chmod ── */}
      <ChmodDialog
        open={chmodState.open}
        currentMode={chmodState.permissions}
        entryName={chmodState.name}
        isDirectory={chmodState.isDirectory}
        onClose={closeChmod}
        onConfirm={async (mode, recursive) => {
          await onChmod(chmodState.path, mode, recursive);
          closeChmod();
        }}
      />

      {/* ── Compress ── */}
      <CompressDialog
        open={compressOpen}
        selectedCount={selectedPaths.size}
        currentPath={currentPath}
        onClose={() => setCompressOpen(false)}
        onConfirm={async (dest, format) => {
          await onCompress(Array.from(selectedPaths), dest, format as 'zip' | 'tar.gz');
          setCompressOpen(false);
          onSelectionClear();
        }}
      />

      {/* ── Copy / Move ── */}
      <PathActionDialog
        open={pathActionState.open}
        title={pathActionState.mode === 'copy' ? 'کپی فایل/پوشه' : 'انتقال فایل/پوشه'}
        description={
          pathActionState.mode === 'copy'
            ? 'پوشه‌ی مقصد برای کپی را مشخص کنید؛ نام فایل/پوشه‌ی مبدا حفظ می‌شود.'
            : 'پوشه‌ی مقصد برای انتقال را مشخص کنید؛ نام فایل/پوشه‌ی مبدا حفظ می‌شود.'
        }
        defaultPath={pathActionState.destinationPath}
        confirmLabel={pathActionState.mode === 'copy' ? 'کپی' : 'انتقال'}
        onClose={closePathAction}
        onConfirm={async (dest) => {
          for (const src of pathActionState.paths) {
            const name   = src.split('/').pop() ?? '';
            const target = dest === '/' ? `/${name}` : `${dest}/${name}`;
            if (pathActionState.mode === 'copy') await onCopy(src, target);
            else                                  await onMove(src, target);
          }
          closePathAction();
          onSelectionClear();
        }}
      />

      {/* ── Extract ── */}
      <ExtractDialog
        open={extractState.open}
        archivePath={extractState.archivePath}
        onClose={closeExtract}
        onConfirm={async (dest) => {
          await onExtract(extractState.archivePath, dest);
          closeExtract();
        }}
      />

      {/* ── Delete ── */}
      <DeleteConfirmDialog
        open={deleteState.open}
        entryName={deleteState.entryName}
        count={deleteState.paths.length}
        onClose={closeDelete}
        onConfirm={async () => {
          if (deleteState.paths.length === 1) {
            await onDelete(deleteState.paths[0], true);
          } else {
            await onBulkDelete(deleteState.paths);
          }
          if (selectedFilePath && deleteState.paths.includes(selectedFilePath)) {
            onFileClosed();
          }
          onSelectionClear();
          closeDelete();
        }}
      />

      {/* ── File Editor ── */}
      <FileEditorDialog
        open={editorState.open}
        filePath={editorState.filePath}
        baseDir={baseDir}
        content={editorState.content}
        isLoading={editorState.isLoading}
        isSaving={editorState.isSaving}
        selectedEntry={selectedEntry}
        onChange={onEditorChange}
        onSave={onEditorSave}
        onClose={closeEditor}
      />
    </>
  );
}
