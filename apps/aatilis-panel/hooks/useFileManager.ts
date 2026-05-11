import { useState, useCallback, useEffect, useRef } from 'react';
import { toast } from 'sonner';

export interface FileEntry {
  name: string;
  path: string;
  type: 'file' | 'directory' | 'symlink' | 'unknown';
  size: number;
  modifiedAt: string;
  permissions: string;
  owner: { uid: number; gid: number };
  target?: string;
}

export interface DiskUsage {
  total: number;
  used: number;
  available: number;
  usedPercent: number;
  mountPoint: string;
}

export interface SearchResult {
  path: string;
  name: string;
  type: FileEntry['type'];
  size: number;
  modifiedAt: string;
}

async function apiFetch(url: string, options?: RequestInit) {
  const res = await fetch(url, options);
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
  return data;
}

export function useFileManager(serverId: string, baseDir: string | null = null) {
  const [entries, setEntries] = useState<FileEntry[]>([]);
  const [currentPath, setCurrentPath] = useState(baseDir || '/');
  const [selectedPaths, setSelectedPaths] = useState<Set<string>>(new Set());
  const [isLoading, setIsLoading] = useState(false);
  const [diskUsage, setDiskUsage] = useState<DiskUsage | null>(null);
  const [searchResults, setSearchResults] = useState<SearchResult[] | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [showHidden, setShowHidden] = useState(false);
  const [sortBy, setSortBy] = useState<'name' | 'size' | 'modifiedAt' | 'type'>('name');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');

  const lastLoadedPath = useRef<string | null>(null);

  const baseParams = useCallback(() => {
    const p = new URLSearchParams({ serverId });
    if (baseDir) p.set('baseDir', baseDir);
    return p;
  }, [serverId, baseDir]);

  const loadDirectory = useCallback(
    async (path: string) => {
      if (!serverId) return;
      setIsLoading(true);
      setSearchResults(null);
      setSelectedPaths(new Set());
      try {
        const params = baseParams();
        params.set('path', path);
        params.set('showHidden', String(showHidden));
        params.set('sortBy', sortBy);
        params.set('sortOrder', sortOrder);
        const data = await apiFetch(`/api/files/list?${params}`);
        setEntries(data.files || []);
        setCurrentPath(path);
        lastLoadedPath.current = path;
      } catch (err) {
        toast.error((err as Error).message || 'خطا در بارگذاری فایل‌ها');
      } finally {
        setIsLoading(false);
      }
    },
    [serverId, baseDir, showHidden, sortBy, sortOrder, baseParams],
  );

  // Re-fetch when sort/hidden settings change (only if a directory has been loaded)
  useEffect(() => {
    if (!serverId || lastLoadedPath.current === null) return;
    loadDirectory(lastLoadedPath.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showHidden, sortBy, sortOrder]);

  const navigateTo = useCallback((path: string) => loadDirectory(path), [loadDirectory]);

  const goUp = useCallback(() => {
    if (!currentPath || currentPath === '/') return;
    if (baseDir && currentPath === baseDir) return;
    const parts = currentPath.split('/').filter(Boolean);
    parts.pop();
    const nextPath = parts.length === 0 ? '/' : `/${parts.join('/')}`;
    loadDirectory(nextPath);
  }, [currentPath, baseDir, loadDirectory]);

  const readFile = useCallback(
    async (path: string): Promise<string> => {
      const params = baseParams();
      params.set('path', path);
      const data = await apiFetch(`/api/files/read?${params}`);
      return data.content ?? '';
    },
    [baseParams],
  );

  const writeFile = useCallback(
    async (path: string, content: string) => {
      const params = baseParams();
      await apiFetch('/api/files/write', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ serverId, baseDir, path, content }),
      });
      toast.success('فایل با موفقیت ذخیره شد');
      await loadDirectory(currentPath);
    },
    [serverId, baseDir, currentPath, loadDirectory, baseParams],
  );

  const createFile = useCallback(
    async (path: string, content = '') => {
      await apiFetch('/api/files/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ serverId, baseDir, path, content }),
      });
      toast.success('فایل ایجاد شد');
      await loadDirectory(currentPath);
    },
    [serverId, baseDir, currentPath, loadDirectory],
  );

  const createDirectory = useCallback(
    async (path: string) => {
      await apiFetch('/api/files/mkdir', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ serverId, baseDir, path }),
      });
      toast.success('پوشه ایجاد شد');
      await loadDirectory(currentPath);
    },
    [serverId, baseDir, currentPath, loadDirectory],
  );

  const deleteEntry = useCallback(
    async (path: string, recursive = false) => {
      await apiFetch('/api/files/delete', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ serverId, baseDir, path, recursive }),
      });
      toast.success('حذف شد');
      await loadDirectory(currentPath);
    },
    [serverId, baseDir, currentPath, loadDirectory],
  );

  const bulkDelete = useCallback(
    async (paths: string[]) => {
      await apiFetch('/api/files/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ serverId, baseDir, paths, operation: 'delete' }),
      });
      toast.success(`${paths.length} مورد حذف شد`);
      await loadDirectory(currentPath);
    },
    [serverId, baseDir, currentPath, loadDirectory],
  );

  const renameEntry = useCallback(
    async (oldPath: string, newPath: string) => {
      await apiFetch('/api/files/rename', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ serverId, baseDir, oldPath, newPath }),
      });
      toast.success('تغییر نام انجام شد');
      await loadDirectory(currentPath);
    },
    [serverId, baseDir, currentPath, loadDirectory],
  );

  const copyEntry = useCallback(
    async (sourcePath: string, destinationPath: string) => {
      await apiFetch('/api/files/copy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ serverId, baseDir, sourcePath, destinationPath }),
      });
      toast.success('کپی انجام شد');
      await loadDirectory(currentPath);
    },
    [serverId, baseDir, currentPath, loadDirectory],
  );

  const moveEntry = useCallback(
    async (sourcePath: string, destinationPath: string) => {
      await apiFetch('/api/files/move', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ serverId, baseDir, sourcePath, destinationPath }),
      });
      toast.success('انتقال انجام شد');
      await loadDirectory(currentPath);
    },
    [serverId, baseDir, currentPath, loadDirectory],
  );

  const chmodEntry = useCallback(
    async (path: string, mode: string, recursive = false) => {
      await apiFetch('/api/files/chmod', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ serverId, baseDir, path, mode, recursive }),
      });
      toast.success('مجوزها تغییر کرد');
      await loadDirectory(currentPath);
    },
    [serverId, baseDir, currentPath, loadDirectory],
  );

  const compressEntries = useCallback(
    async (paths: string[], destinationPath: string, format: string) => {
      await apiFetch('/api/files/compress', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ serverId, baseDir, paths, destinationPath, format }),
      });
      toast.success('فشرده‌سازی انجام شد');
      await loadDirectory(currentPath);
    },
    [serverId, baseDir, currentPath, loadDirectory],
  );

  const extractEntry = useCallback(
    async (archivePath: string, destinationPath: string) => {
      await apiFetch('/api/files/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ serverId, baseDir, archivePath, destinationPath }),
      });
      toast.success('از حالت فشرده خارج شد');
      await loadDirectory(currentPath);
    },
    [serverId, baseDir, currentPath, loadDirectory],
  );

  const uploadFile = useCallback(
    (file: File, destinationPath: string, onProgress?: (pct: number) => void): Promise<void> => {
      return new Promise((resolve, reject) => {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('serverId', serverId);
        if (baseDir) formData.append('baseDir', baseDir);
        formData.append('destinationPath', destinationPath);
        const xhr = new XMLHttpRequest();
        xhr.open('POST', '/api/files/upload');
        xhr.upload.onprogress = (e) => {
          if (e.lengthComputable && onProgress) onProgress(Math.round((e.loaded / e.total) * 100));
        };
        xhr.onload = async () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            await loadDirectory(currentPath);
            resolve();
          } else {
            try { reject(new Error(JSON.parse(xhr.responseText).error || 'خطا در آپلود')); }
            catch { reject(new Error('خطا در آپلود')); }
          }
        };
        xhr.onerror = () => reject(new Error('خطا در اتصال'));
        xhr.send(formData);
      });
    },
    [serverId, baseDir, currentPath, loadDirectory],
  );

  const searchFiles = useCallback(
    async (query: string) => {
      setIsSearching(true);
      try {
        const params = baseParams();
        params.set('pattern', query);
        params.set('searchPath', currentPath);
        const data = await apiFetch(`/api/files/search?${params}`);
        setSearchResults(data.results || []);
      } catch (err) {
        toast.error((err as Error).message || 'خطا در جستجو');
      } finally {
        setIsSearching(false);
      }
    },
    [currentPath, baseParams],
  );

  const clearSearch = useCallback(() => {
    setSearchResults(null);
  }, []);

  const loadDiskUsage = useCallback(async () => {
    try {
      const params = baseParams();
      const data = await apiFetch(`/api/files/context?${params}`);
      setDiskUsage(data.disk || null);
    } catch (err) {
      console.error('خطا در بارگذاری disk usage:', err);
    }
  }, [baseParams]);

  const toggleSelectAll = useCallback(() => {
    if (selectedPaths.size === entries.length) {
      setSelectedPaths(new Set());
    } else {
      setSelectedPaths(new Set(entries.map((e) => e.path)));
    }
  }, [entries, selectedPaths]);

  const toggleSelect = useCallback((path: string) => {
    setSelectedPaths((prev) => {
      const next = new Set(prev);
      if (next.has(path)) next.delete(path);
      else next.add(path);
      return next;
    });
  }, []);

  return {
    entries,
    currentPath,
    selectedPaths,
    isLoading,
    diskUsage,
    searchResults,
    isSearching,
    showHidden,
    sortBy,
    sortOrder,
    setShowHidden,
    setSortBy,
    setSortOrder,
    loadDirectory,
    navigateTo,
    goUp,
    readFile,
    writeFile,
    createFile,
    createDirectory,
    deleteEntry,
    bulkDelete,
    renameEntry,
    copyEntry,
    moveEntry,
    chmodEntry,
    compressEntries,
    extractEntry,
    uploadFile,
    searchFiles,
    clearSearch,
    loadDiskUsage,
    toggleSelectAll,
    toggleSelect,
  };
}
