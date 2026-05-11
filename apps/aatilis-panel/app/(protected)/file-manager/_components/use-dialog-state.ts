import { useState } from 'react';

export interface RenameState {
  open: boolean;
  path: string;
  name: string;
}

export interface ChmodState {
  open: boolean;
  path: string;
  name: string;
  permissions: string;
  isDirectory: boolean;
}

export interface PathActionState {
  open: boolean;
  mode: 'copy' | 'move';
  paths: string[];
  destinationPath: string;
}

export interface DeleteState {
  open: boolean;
  paths: string[];
  entryName: string;
}

export interface EditorState {
  open: boolean;
  filePath: string | null;
  content: string;
  isLoading: boolean;
  isSaving: boolean;
}

const RENAME_DEFAULT: RenameState     = { open: false, path: '', name: '' };
const CHMOD_DEFAULT:  ChmodState      = { open: false, path: '', name: '', permissions: '644', isDirectory: false };
const PATH_ACT_DEF:   PathActionState = { open: false, mode: 'copy', paths: [], destinationPath: '/' };
const DELETE_DEFAULT: DeleteState     = { open: false, paths: [], entryName: '' };
const EDITOR_DEFAULT: EditorState     = { open: false, filePath: null, content: '', isLoading: false, isSaving: false };
const EXTRACT_DEFAULT = { open: false, archivePath: '' };

export function useDialogState() {
  const [renameState,     setRenameState]     = useState<RenameState>(RENAME_DEFAULT);
  const [newFolderOpen,   setNewFolderOpen]   = useState(false);
  const [newFileOpen,     setNewFileOpen]     = useState(false);
  const [chmodState,      setChmodState]      = useState<ChmodState>(CHMOD_DEFAULT);
  const [compressOpen,    setCompressOpen]    = useState(false);
  const [extractState,    setExtractState]    = useState(EXTRACT_DEFAULT);
  const [pathActionState, setPathActionState] = useState<PathActionState>(PATH_ACT_DEF);
  const [deleteState,     setDeleteState]     = useState<DeleteState>(DELETE_DEFAULT);
  const [editorState,     setEditorState]     = useState<EditorState>(EDITOR_DEFAULT);

  /** فایل رو با loading state باز می‌کنه، بعد content ست میشه */
  function openEditor(filePath: string) {
    setEditorState({ open: true, filePath, content: '', isLoading: true, isSaving: false });
  }

  /** بعد از دریافت محتوا از server */
  function setEditorContent(content: string) {
    setEditorState((prev) => ({ ...prev, content, isLoading: false }));
  }

  function setEditorSaving(isSaving: boolean) {
    setEditorState((prev) => ({ ...prev, isSaving }));
  }

  function updateEditorContent(content: string) {
    setEditorState((prev) => ({ ...prev, content }));
  }

  return {
    // state
    renameState,
    newFolderOpen,
    newFileOpen,
    chmodState,
    compressOpen,
    extractState,
    pathActionState,
    deleteState,
    editorState,
    // setters
    setRenameState,
    setNewFolderOpen,
    setNewFileOpen,
    setChmodState,
    setCompressOpen,
    setExtractState,
    setPathActionState,
    setDeleteState,
    setEditorState,
    // editor helpers
    openEditor,
    setEditorContent,
    setEditorSaving,
    updateEditorContent,
    // reset helpers
    closeRename:     () => setRenameState(RENAME_DEFAULT),
    closeChmod:      () => setChmodState(CHMOD_DEFAULT),
    closePathAction: () => setPathActionState(PATH_ACT_DEF),
    closeDelete:     () => setDeleteState(DELETE_DEFAULT),
    closeExtract:    () => setExtractState(EXTRACT_DEFAULT),
    closeEditor:     () => setEditorState(EDITOR_DEFAULT),
  };
}
