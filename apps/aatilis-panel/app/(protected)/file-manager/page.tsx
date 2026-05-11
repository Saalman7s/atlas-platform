'use client';

import { ChangeEvent, Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { toast } from 'sonner';
import { Container } from '@/components/common/container';
import {
  Toolbar, ToolbarActions, ToolbarDescription, ToolbarHeading, ToolbarPageTitle,
} from '@/partials/common/toolbar';
import { useSettings } from '@/providers/settings-provider';
import {
  Card, CardFooter, CardHeader, CardHeading, CardTable, CardToolbar,
} from '@/components/ui/card';
import { useFileManager, type FileEntry } from '@/hooks/useFileManager';
import { FileDialogs } from './_components/file-dialogs';
import { useDialogState } from './_components/use-dialog-state';

import {
  Archive, ChevronLeft, Copy, Download, EllipsisVertical, FilePenLine,
  FilePlus, FileText, Filter, Folder, FolderPlus, Link2, MoveRight,
  RefreshCw, Search, Settings2, Shield, Trash2, Upload, X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { DataGrid, useDataGrid } from '@/components/ui/data-grid';
import { DataGridColumnHeader } from '@/components/ui/data-grid-column-header';
import { DataGridColumnVisibility } from '@/components/ui/data-grid-column-visibility';
import { DataGridPagination } from '@/components/ui/data-grid-pagination';
import {
  DataGridTable, DataGridTableRowSelect, DataGridTableRowSelectAll,
} from '@/components/ui/data-grid-table';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import {
  getCoreRowModel, getPaginationRowModel,
  type ColumnDef, type PaginationState, type RowSelectionState, type SortingState,
  useReactTable,
} from '@tanstack/react-table';
import { cn } from '@/lib/utils';
import { formatBytes, formatDate } from '@/components/file-manager/file-table-utils';

interface SiteOption {
  id: string;
  label: string;
  aaPanelSiteName: string | null;
  baseDir: string | null;
}

const WWWROOT = '/www/wwwroot';

const sortItems = [
  { value: 'name',       label: 'نام' },
  { value: 'type',       label: 'نوع' },
  { value: 'size',       label: 'اندازه' },
  { value: 'modifiedAt', label: 'آخرین تغییر' },
] as const;

const orderItems = [
  { value: 'asc',  label: 'صعودی' },
  { value: 'desc', label: 'نزولی' },
] as const;

function stripBase(path: string, baseDir: string | null): string {
  if (!baseDir) return path;
  const base = baseDir.endsWith('/') ? baseDir : baseDir + '/';
  return path.startsWith(base) ? path.slice(base.length) : path;
}

function displayPath(path: string, baseDir: string | null): string {
  // نمایش نسبت به /www/wwwroot/ تا نام سایت هم دیده بشه
  const wwwrootBase = WWWROOT.endsWith('/') ? WWWROOT : WWWROOT + '/';
  if (path.startsWith(wwwrootBase)) return path.slice(wwwrootBase.length);
  // اگر baseDir داشتیم ولی خارج از WWWROOT بود، نسبت به baseDir نمایش بده
  return stripBase(path, baseDir);
}

function EntryIcon({ type }: { type: string }) {
  if (type === 'directory') return <Folder className="w-4 h-4" />;
  if (type === 'symlink')   return <Link2  className="w-4 h-4" />;
  return <FileText className="w-4 h-4" />;
}

interface SitesAPIResponse {
  success: boolean;
  isAdmin: boolean;
  sites: Array<{
    id: string;
    domain: string | null;
    subdomain: string;
    aaPanelSiteName: string | null;
    status: string;
  }>;
}

function createColumns(opts: {
  baseDir: string | null;
  onNavigate: (p: string) => void;
  onOpenFile: (p: string) => void;
  onDelete:   (paths: string[]) => void;
  onRename:   (paths: string[]) => void;
  onCopy:     (paths: string[]) => void;
  onMove:     (paths: string[]) => void;
  onChmod:    (paths: string[]) => void;
  onCompress: (paths: string[]) => void;
  onExtract:  (path: string)    => void;
  onDownload: (paths: string[]) => void;
}): ColumnDef<FileEntry>[] {
  const handleOpen = (entry: FileEntry) =>
    entry.type === 'directory' ? opts.onNavigate(entry.path) : opts.onOpenFile(entry.path);

  return [
    {
      id: 'select',
      header: () => <DataGridTableRowSelectAll />,
      cell: ({ row }) => <DataGridTableRowSelect row={row} />,
      enableSorting: false, enableHiding: false, size: 44,
    },
    {
      accessorKey: 'name',
      size: 320,
      header: ({ column }) => <DataGridColumnHeader column={column} title="نام" />,
      cell: ({ row }) => {
        const entry = row.original;
        const rel = displayPath(entry.path, opts.baseDir);
        return (
          <div role="button" tabIndex={0} onClick={() => handleOpen(entry)}
            onKeyDown={(e) => e.key === 'Enter' && handleOpen(entry)}
            className="flex w-full items-center gap-3 text-start cursor-pointer">
            <div className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-lg',
              entry.type === 'directory' ? 'bg-primary/10 text-primary'
                : entry.type === 'symlink' ? 'bg-amber-500/10 text-amber-600'
                : 'bg-muted text-muted-foreground')}>
              <EntryIcon type={entry.type} />
            </div>
            <div className="min-w-0">
              <p className="truncate font-medium leading-none">{entry.name}</p>
              <div className="mt-1 flex items-center gap-1 group/path">
                <p className="truncate text-xs text-muted-foreground" dir="ltr">{rel}</p>
                <div
                  role="button"
                  tabIndex={0}
                  className="opacity-0 group-hover/path:opacity-100 transition-opacity shrink-0"
                  onClick={(e) => { e.stopPropagation(); navigator.clipboard.writeText(rel); toast.success('آدرس کپی شد'); }}
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.stopPropagation(); navigator.clipboard.writeText(rel); toast.success('آدرس کپی شد'); } }}
                  title="کپی آدرس"
                >
                  <Copy className="w-3 h-3 text-muted-foreground hover:text-foreground" />
                </div>
              </div>
            </div>
          </div>
        );
      },
    },
    {
      accessorKey: 'type',
      size: 90,
      header: ({ column }) => <DataGridColumnHeader column={column} title="نوع" />,
      cell: ({ row }) => {
        const map: Record<string, { label: string; color: string }> = {
          directory: { label: 'پوشه', color: 'bg-primary/10 text-primary' },
          file:      { label: 'فایل', color: 'bg-muted text-muted-foreground' },
          symlink:   { label: 'لینک', color: 'bg-amber-500/10 text-amber-600' },
        };
        const t = map[row.original.type] ?? { label: row.original.type, color: 'bg-muted text-muted-foreground' };
        return <span className={cn('inline-flex items-center rounded px-2 py-0.5 text-xs font-medium', t.color)}>{t.label}</span>;
      },
    },
    {
      accessorKey: 'size',
      size: 100,
      header: ({ column }) => <DataGridColumnHeader column={column} title="اندازه" />,
      cell: ({ row }) => (
        <span className="font-mono text-sm" dir="ltr">
          {row.original.type === 'directory' ? '—' : formatBytes(row.original.size)}
        </span>
      ),
    },
    {
      accessorKey: 'modifiedAt',
      size: 150,
      header: ({ column }) => <DataGridColumnHeader column={column} title="آخرین تغییر" />,
      cell: ({ row }) => <span className="text-sm">{formatDate(row.original.modifiedAt)}</span>,
    },
    {
      accessorKey: 'permissions',
      size: 110,
      header: ({ column }) => <DataGridColumnHeader column={column} title="مجوزها" />,
      cell: ({ row }) => <span className="font-mono text-sm" dir="ltr">{row.original.permissions}</span>,
    },
    {
      id: 'actions',
      header: () => null,
      enableSorting: false,
      size: 60,
      cell: ({ row }) => {
        const entry = row.original;
        return (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" mode="icon" size="sm"><EllipsisVertical /></Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-44">
              <DropdownMenuItem onClick={() => handleOpen(entry)} className="gap-2">
                <EntryIcon type={entry.type} />
                {entry.type === 'directory' ? 'باز کردن' : 'ویرایش'}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => opts.onRename([entry.path])}   className="gap-2"><FilePenLine className="w-4 h-4" />تغییر نام</DropdownMenuItem>
              <DropdownMenuItem onClick={() => opts.onCopy([entry.path])}     className="gap-2"><Copy        className="w-4 h-4" />کپی</DropdownMenuItem>
              <DropdownMenuItem onClick={() => opts.onMove([entry.path])}     className="gap-2"><MoveRight   className="w-4 h-4" />انتقال</DropdownMenuItem>
              <DropdownMenuItem onClick={() => opts.onChmod([entry.path])}    className="gap-2"><Shield      className="w-4 h-4" />مجوزها</DropdownMenuItem>
              <DropdownMenuItem onClick={() => opts.onCompress([entry.path])} className="gap-2"><Archive     className="w-4 h-4" />فشرده‌سازی</DropdownMenuItem>
              {/\.(tar\.gz|tar\.bz2|tar|zip|tgz|tbz2)$/i.test(entry.name) && (
                <DropdownMenuItem onClick={() => opts.onExtract(entry.path)} className="gap-2"><Archive className="w-4 h-4" />استخراج</DropdownMenuItem>
              )}
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => opts.onDownload([entry.path])} className="gap-2"><Download    className="w-4 h-4" />دانلود</DropdownMenuItem>
              <DropdownMenuItem onClick={() => opts.onDelete([entry.path])}
                className="gap-2 text-destructive focus:text-destructive"><Trash2 className="w-4 h-4" />حذف</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        );
      },
    },
  ];
}

export default function FileManagerPage() {
  const searchParams    = useSearchParams();
  const requestedSiteId = searchParams.get('siteId');
  const serverId        = searchParams.get('serverId') || 'dev-server';
  const { settings }   = useSettings();

  const [siteOptions,      setSiteOptions]      = useState<SiteOption[]>([]);
  const [isAdmin,          setIsAdmin]          = useState(false);
  const [isLoadingOptions, setIsLoadingOptions] = useState(true);
  const [selectedOption,   setSelectedOption]   = useState<SiteOption | null>(null);

  const dialogs = useDialogState();
  const baseDir = selectedOption?.baseDir ?? null;

  const {
    entries, currentPath, isLoading,
    searchResults, showHidden, sortBy, sortOrder,
    setShowHidden, setSortBy, setSortOrder,
    loadDirectory, navigateTo, goUp, readFile, writeFile,
    createFile, createDirectory, deleteEntry, bulkDelete,
    renameEntry, copyEntry, moveEntry, chmodEntry,
    compressEntries, extractEntry, uploadFile, searchFiles, clearSearch,
    loadDiskUsage,
  } = useFileManager(serverId, baseDir);

  const [searchQuery, setSearchQuery] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 25 });
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});

  // selectedPaths از rowSelection ساخته می‌شه (کلید = path فایل)
  const selectedPaths = useMemo(() => new Set(Object.keys(rowSelection).filter((k) => rowSelection[k])), [rowSelection]);

  useEffect(() => {
    (async () => {
      setIsLoadingOptions(true);
      try {
        const res  = await fetch('/api/sites');
        const data: SitesAPIResponse = await res.json();
        if (!data.success) return;
        const options: SiteOption[] = [];
        if (data.isAdmin) {
          options.push({ id: '__root__', label: 'روت سرور', aaPanelSiteName: null, baseDir: null });
        }
        for (const site of data.sites) {
          const label = site.domain || site.aaPanelSiteName || site.subdomain;
          options.push({
            id: site.id, label,
            aaPanelSiteName: site.aaPanelSiteName,
            baseDir: site.aaPanelSiteName ? `${WWWROOT}/${site.aaPanelSiteName}` : null,
          });
        }
        setSiteOptions(options);
        setIsAdmin(data.isAdmin);
        const initial = requestedSiteId
          ? (options.find((o) => o.id === requestedSiteId) ?? options[0])
          : options[0];
        setSelectedOption(initial ?? null);
      } catch {
        toast.error('خطا در بارگذاری لیست سایت‌ها');
      } finally {
        setIsLoadingOptions(false);
      }
    })();
  }, [requestedSiteId]);

  useEffect(() => {
    if (!selectedOption) return;
    loadDirectory(selectedOption.baseDir ?? '/');
    loadDiskUsage();
    setSearchQuery('');
    dialogs.closeEditor();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedOption]);

  const activeEntries = useMemo<FileEntry[]>(() => {
    if (!searchResults) return entries;
    return searchResults.map((item) => ({
      name: item.name, path: item.path, type: item.type,
      size: item.size, modifiedAt: item.modifiedAt,
      permissions: '---', owner: { uid: 0, gid: 0 },
    }));
  }, [entries, searchResults]);

  const sorting = useMemo<SortingState>(
    () => [{ id: sortBy || 'name', desc: (sortOrder || 'asc') === 'desc' }],
    [sortBy, sortOrder],
  );

  const openFile = async (path: string) => {
    dialogs.setEditorState({ open: true, filePath: path, content: '', isLoading: true, isSaving: false });
    try {
      const content = await readFile(path);
      dialogs.setEditorState({ open: true, filePath: path, content, isLoading: false, isSaving: false });
    } catch (err) {
      toast.error((err as Error).message || 'خطا در خواندن فایل');
      dialogs.closeEditor();
    }
  };

  const saveFile = async () => {
    const { filePath, content } = dialogs.editorState;
    if (!filePath) return;
    dialogs.setEditorState((prev) => ({ ...prev, isSaving: true }));
    try {
      await writeFile(filePath, content);
      toast.success('فایل با موفقیت ذخیره شد');
    } catch (err) {
      toast.error((err as Error).message || 'خطا در ذخیره فایل');
    } finally {
      dialogs.setEditorState((prev) => ({ ...prev, isSaving: false }));
    }
  };

  const handleDelete = (paths: string[]) => {
    dialogs.setDeleteState({
      open: true, paths,
      entryName: paths.length > 1 ? `${paths.length} مورد` : (paths[0]?.split('/').pop() ?? ''),
    });
  };

  const handleRename = (paths: string[]) => {
    if (paths.length !== 1) { toast.info('تغییر نام فقط برای یک مورد'); return; }
    const p = paths[0];
    dialogs.setRenameState({ open: true, path: p, name: p.split('/').pop() ?? '' });
  };

  const handleChmod = (paths: string[]) => {
    if (paths.length !== 1) { toast.info('تغییر مجوز فعلاً فقط برای یک مورد'); return; }
    const entry = entries.find((e) => e.path === paths[0]);
    if (!entry) return;
    dialogs.setChmodState({
      open: true, path: entry.path, name: entry.name,
      permissions: entry.permissions, isDirectory: entry.type === 'directory',
    });
  };

  const handlePathAction = (mode: 'copy' | 'move', paths: string[]) => {
    if (!paths.length) return;
    const last = paths[0]?.split('/').pop() ?? '';
    const dest = currentPath === '/' ? `/${last}` : `${currentPath}/${last}`;
    dialogs.setPathActionState({ open: true, mode, paths, destinationPath: dest });
  };

  const handleDownload = (paths: string[]) => {
    if (paths.length !== 1) { toast.info('دانلود فعلاً فقط برای یک فایل'); return; }
    const params = new URLSearchParams({ serverId, path: paths[0] });
    if (baseDir) params.set('baseDir', baseDir);
    window.open(`/api/files/download?${params}`, '_blank');
  };

  const columns = useMemo(() => createColumns({
    baseDir,
    onNavigate: navigateTo,
    onOpenFile:  openFile,
    onDelete:    handleDelete,
    onRename:    handleRename,
    onCopy:      (paths) => handlePathAction('copy', paths),
    onMove:      (paths) => handlePathAction('move', paths),
    onChmod:     handleChmod,
    onCompress:  (paths) => { if (paths.length) dialogs.setCompressOpen(true); },
    onExtract:   (path)  => dialogs.setExtractState({ open: true, archivePath: path }),
    onDownload:  handleDownload,
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [activeEntries, baseDir]);

  const table = useReactTable({
    data: activeEntries,
    columns,
    state: { pagination, sorting, rowSelection },
    getRowId: (row) => row.path,
    onPaginationChange: setPagination,
    onRowSelectionChange: setRowSelection,
    onSortingChange: (updater) => {
      const next = typeof updater === 'function' ? updater(sorting) : updater;
      const col = next[0];
      if (!col) return;
      setSortBy(col.id as 'name' | 'size' | 'modifiedAt' | 'type');
      setSortOrder(col.desc ? 'desc' : 'asc');
    },
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    enableRowSelection: true,
    columnResizeMode: 'onChange',
    manualSorting: true,
  });

  const relPath = displayPath(currentPath, baseDir);

  return (
    <Fragment>
      {settings?.layout === 'main' && (
        <Container>
          <Toolbar>
            <ToolbarHeading>
              <ToolbarPageTitle />
              <ToolbarDescription>
                مرور، ویرایش، آپلود و مدیریت فایل‌های سرور
              </ToolbarDescription>
            </ToolbarHeading>
            <ToolbarActions>
              {siteOptions.length > 0 && (
                <Select
                  value={selectedOption?.id ?? ''}
                  onValueChange={(val) => {
                    const opt = siteOptions.find((o) => o.id === val);
                    if (opt) setSelectedOption(opt);
                  }}
                  disabled={isLoadingOptions}
                >
                  <SelectTrigger className="w-48">
                    <SelectValue placeholder={isLoadingOptions ? 'بارگذاری...' : 'انتخاب سایت'} />
                  </SelectTrigger>
                  <SelectContent>
                    {siteOptions.map((opt) => (
                      <SelectItem key={opt.id} value={opt.id}>{opt.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
              {selectedOption && (
                <>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button variant="outline">
                        <Filter />فیلترها
                        {showHidden && <Badge size="sm" variant="outline">1</Badge>}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-48 p-3" align="start">
                      <div className="space-y-3">
                        <div className="text-xs font-medium text-muted-foreground">نمایش</div>
                        <div className="flex items-center gap-2.5">
                          <Checkbox id="show-hidden-tb" checked={showHidden}
                            onCheckedChange={(c) => setShowHidden(c === true)} />
                          <Label htmlFor="show-hidden-tb" className="grow font-normal">نمایش فایل‌های مخفی</Label>
                        </div>
                      </div>
                    </PopoverContent>
                  </Popover>
                  <DataGridColumnVisibility
                    table={table}
                    trigger={<Button variant="outline"><Settings2 />ستون‌ها</Button>}
                  />
                </>
              )}
            </ToolbarActions>
          </Toolbar>
        </Container>
      )}

      <Container>
        <div className="grid gap-5 lg:gap-7.5">
          {!selectedOption ? (
            <Card>
              <div className="py-16 text-center text-muted-foreground">
                {isLoadingOptions ? 'در حال بارگذاری...' : 'ابتدا یک سایت انتخاب کنید.'}
              </div>
            </Card>
          ) : (
            <>
              {/* breadcrumb path bar */}
              <div className="flex items-center gap-2 min-w-0 px-1" dir="ltr">
                <Button variant="outline" size="sm" onClick={goUp} disabled={currentPath === '/'}>
                  <ChevronLeft className="w-4 h-4" />
                </Button>
                <div className="flex items-center gap-1 overflow-x-auto flex-1 scrollbar-none text-sm">
                  {(relPath ? relPath.split('/').filter(Boolean) : []).reduce<{ label: string; parts: string[] }[]>(
                    (acc, part) => {
                      const parts = [...(acc[acc.length - 1]?.parts ?? []), part];
                      return [...acc, { label: part, parts }];
                    },
                    [],
                  ).map(({ label, parts }, idx, arr) => (
                    <Fragment key={parts.join('/')}>
                      <button
                        type="button"
                        className={cn('whitespace-nowrap px-1 rounded hover:text-primary transition-colors', idx === arr.length - 1 ? 'font-semibold text-foreground' : 'text-muted-foreground')}
                        onClick={() => {
                          const target = baseDir ? `${baseDir}/${parts.join('/')}` : `/${parts.join('/')}`;
                          loadDirectory(target);
                        }}
                      >
                        {label}
                      </button>
                      {idx < arr.length - 1 && <ChevronLeft className="w-3 h-3 text-muted-foreground shrink-0 rtl:rotate-180" />}
                    </Fragment>
                  ))}
                  {(!relPath || relPath === '/') && <span className="text-muted-foreground px-1">Root</span>}
                </div>
              </div>
            <DataGrid
              table={table}
              recordCount={activeEntries.length}
              isLoading={Boolean(isLoading)}
              tableLayout={{ columnsPinnable: true, columnsMovable: true, columnsVisibility: true, cellBorder: true }}
            >
              <Card>
                <CardHeader>
                  <CardHeading>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <div className="relative">
                        <Search className="size-4 text-muted-foreground absolute start-3 top-1/2 -translate-y-1/2" />
                        <Input
                          placeholder="جستجو در فایل‌ها..."
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key !== 'Enter') return;
                            searchQuery.trim() ? searchFiles(searchQuery) : clearSearch();
                          }}
                          className="ps-9 w-52"
                        />
                        {searchQuery.length > 0 && (
                          <Button mode="icon" variant="ghost"
                            className="absolute end-1.5 top-1/2 -translate-y-1/2 h-6 w-6"
                            onClick={() => { setSearchQuery(''); clearSearch(); }}>
                            <X />
                          </Button>
                        )}
                      </div>

                      <Popover>
                        <PopoverTrigger asChild>
                          <Button variant="outline">
                            <Filter />مرتب‌سازی
                            <Badge size="sm" variant="outline">
                              {sortItems.find((i) => i.value === sortBy)?.label}
                            </Badge>
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-56 p-3" align="start">
                          <div className="space-y-4">
                            <div className="space-y-3">
                              <div className="text-xs font-medium text-muted-foreground">ستون</div>
                              {sortItems.map((item) => (
                                <div key={item.value} className="flex items-center gap-2.5">
                                  <Checkbox id={`sort-${item.value}`} checked={sortBy === item.value}
                                    onCheckedChange={(c) => c && setSortBy(item.value)} />
                                  <Label htmlFor={`sort-${item.value}`} className="grow font-normal">{item.label}</Label>
                                </div>
                              ))}
                            </div>
                            <div className="space-y-3">
                              <div className="text-xs font-medium text-muted-foreground">ترتیب</div>
                              {orderItems.map((item) => (
                                <div key={item.value} className="flex items-center gap-2.5">
                                  <Checkbox id={`order-${item.value}`} checked={sortOrder === item.value}
                                    onCheckedChange={(c) => c && setSortOrder(item.value)} />
                                  <Label htmlFor={`order-${item.value}`} className="grow font-normal">{item.label}</Label>
                                </div>
                              ))}
                            </div>
                          </div>
                        </PopoverContent>
                      </Popover>

                    </div>
                  </CardHeading>
                  <CardToolbar>
                    {selectedPaths.size > 0 ? (
                      <>
                        <span className="flex items-center gap-1.5 text-sm text-muted-foreground border rounded-md px-2.5 py-1.5">
                          <Badge variant="primary" size="sm">{selectedPaths.size}</Badge>
                          مورد انتخاب شده
                        </span>
                        <Button variant="outline" onClick={() => handleRename(Array.from(selectedPaths))}>
                          <FilePenLine className="w-4 h-4" />تغییر نام
                        </Button>
                        <Button variant="outline" onClick={() => handlePathAction('copy', Array.from(selectedPaths))}>
                          <Copy className="w-4 h-4" />کپی
                        </Button>
                        <Button variant="outline" onClick={() => handlePathAction('move', Array.from(selectedPaths))}>
                          <MoveRight className="w-4 h-4" />انتقال
                        </Button>
                        <Button variant="outline" onClick={() => handleChmod(Array.from(selectedPaths))}>
                          <Shield className="w-4 h-4" />مجوزها
                        </Button>
                        <Button variant="outline" onClick={() => { if (selectedPaths.size) dialogs.setCompressOpen(true); }}>
                          <Archive className="w-4 h-4" />فشرده‌سازی
                        </Button>
                        <Button variant="outline" onClick={() => handleDownload(Array.from(selectedPaths))}>
                          <Download className="w-4 h-4" />دانلود
                        </Button>
                        <Button variant="destructive" onClick={() => handleDelete(Array.from(selectedPaths))}>
                          <Trash2 className="w-4 h-4" />حذف
                        </Button>
                      </>
                    ) : (
                      <>
                        <Button variant="outline" onClick={() => loadDirectory(currentPath)} disabled={isLoading}>
                          <RefreshCw className="w-4 h-4" />بازخوانی
                        </Button>
                        <Button variant="outline" onClick={() => dialogs.setNewFolderOpen(true)}>
                          <FolderPlus className="w-4 h-4" />پوشه جدید
                        </Button>
                        <Button variant="outline" onClick={() => dialogs.setNewFileOpen(true)}>
                          <FilePlus className="w-4 h-4" />فایل جدید
                        </Button>
                        <Button variant="outline" onClick={() => fileInputRef.current?.click()}>
                          <Upload className="w-4 h-4" />آپلود
                        </Button>
                        <input ref={fileInputRef} type="file" multiple className="hidden"
                          onChange={(e: ChangeEvent<HTMLInputElement>) => {
                            const files = e.target.files ? Array.from(e.target.files) : [];
                            files.forEach((file) => {
                              const toastId = toast.loading(`آپلود ${file.name}… 0%`);
                              uploadFile(file, currentPath, (pct) => toast.loading(`آپلود ${file.name}… ${pct}%`, { id: toastId }))
                                .then(() => toast.success(`${file.name} آپلود شد`, { id: toastId }))
                                .catch((err: Error) => toast.error(err.message, { id: toastId }));
                            });
                            e.target.value = '';
                          }} />
                      </>
                    )}
                  </CardToolbar>
                </CardHeader>
                <CardTable>
                  <ScrollArea>
                    <DataGridTable />
                    <ScrollBar orientation="horizontal" />
                  </ScrollArea>
                </CardTable>
                <CardFooter>
                  <DataGridPagination />
                </CardFooter>
              </Card>
            </DataGrid>
            </>
          )}
        </div>
      </Container>

      <FileDialogs
        dialogs={dialogs}
        currentPath={currentPath}
        baseDir={baseDir}
        selectedPaths={selectedPaths}
        selectedFilePath={dialogs.editorState.filePath}
        entries={entries}
        onRename={renameEntry}
        onCreateFile={createFile}
        onCreateDir={createDirectory}
        onChmod={chmodEntry}
        onCompress={compressEntries}
        onExtract={extractEntry}
        onCopy={copyEntry}
        onMove={moveEntry}
        onDelete={deleteEntry}
        onBulkDelete={bulkDelete}
        onOpenFile={openFile}
        onFileClosed={dialogs.closeEditor}
        onSelectionClear={() => setRowSelection({})}
        onEditorSave={saveFile}
        onEditorChange={(content) =>
          dialogs.setEditorState((prev) => ({ ...prev, content }))
        }
      />
    </Fragment>
  );
}
