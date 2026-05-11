// ─── Core Types ───────────────────────────────────────────────────────────────

export type FileType = 'file' | 'directory' | 'symlink' | 'unknown';

export interface FileEntry {
  name: string;
  path: string;
  type: FileType;
  size: number;
  modifiedAt: string; // ISO 8601
  permissions: string; // octal string: "644"
  owner: {
    uid: number;
    gid: number;
  };
  target?: string; // برای symlink
  mimeType?: string;
}

export interface DiskUsage {
  total: number;      // bytes
  used: number;       // bytes
  available: number;  // bytes
  usedPercent: number;
  mountPoint: string;
}

// ─── Request Types ────────────────────────────────────────────────────────────

export interface ListDirectoryParams {
  serverId: string;
  path: string;
  baseDir?: string; // ← جدید: مسیر پایه محدودکننده
  showHidden?: boolean;
  sortBy?: 'name' | 'size' | 'modifiedAt' | 'type';
  sortOrder?: 'asc' | 'desc';
}

export interface ReadFileParams {
  serverId: string;
  path: string;
  baseDir?: string; // ← جدید
  encoding?: 'utf8' | 'base64' | 'binary';
}

export interface WriteFileParams {
  serverId: string;
  path: string;
  baseDir?: string; // ← جدید
  content: string;
  encoding?: 'utf8' | 'base64';
  createDirs?: boolean; // mkdir -p برای parent directories
}

export interface CreateDirectoryParams {
  serverId: string;
  path: string;
  baseDir?: string; // ← جدید
  recursive?: boolean;
}

export interface DeleteParams {
  serverId: string;
  path: string;
  baseDir?: string; // ← جدید
  recursive?: boolean;
}

export interface RenameParams {
  serverId: string;
  oldPath: string;
  newPath: string;
  baseDir?: string; // ← جدید: هر دو مسیر باید در baseDir باشند
}

export interface CopyParams {
  serverId: string;
  sourcePath: string;
  destinationPath: string;
  baseDir?: string; // ← جدید
  overwrite?: boolean;
}

export interface MoveParams {
  serverId: string;
  sourcePath: string;
  destinationPath: string;
  baseDir?: string; // ← جدید
  overwrite?: boolean;
}

export interface ChmodParams {
  serverId: string;
  path: string;
  baseDir?: string; // ← جدید
  mode: string; // octal: "755"
  recursive?: boolean;
}

export interface ChownParams {
  serverId: string;
  path: string;
  baseDir?: string; // ← جدید
  owner: string; // "user:group" یا "uid:gid"
  recursive?: boolean;
}

// ─── Bulk Operations ──────────────────────────────────────────────────────────

export type BulkOperationType = 'delete' | 'move' | 'copy' | 'chmod' | 'chown';

export interface BulkOperationParams {
  serverId: string;
  baseDir?: string; // ← جدید: تمام مسیرها باید در baseDir باشند
  operation: BulkOperationType;
  paths: string[];
  // برای move/copy
  destination?: string;
  // برای chmod
  mode?: string;
  // برای chown
  owner?: string;
  recursive?: boolean;
}

export interface BulkOperationResult {
  total: number;
  succeeded: number;
  failed: number;
  errors: Array<{
    path: string;
    error: string;
  }>;
}

// ─── Search ───────────────────────────────────────────────────────────────────

export interface SearchParams {
  serverId: string;
  searchPath: string;
  baseDir?: string; // ← جدید: جستجو فقط در baseDir
  pattern: string;
  type?: 'file' | 'directory' | 'both';
  maxDepth?: number;
  maxResults?: number;
  caseSensitive?: boolean;
  useRegex?: boolean;
}

export interface SearchResult {
  path: string;
  name: string;
  type: FileType;
  size: number;
  modifiedAt: string;
}

// ─── Archive ─────────────────────────────────────────────────────────────────

export type ArchiveFormat = 'tar.gz' | 'tar.bz2' | 'tar' | 'zip';

export interface CompressParams {
  serverId: string;
  baseDir?: string; // ← جدید: تمام مسیرها باید در baseDir باشند
  paths: string[];                // فایل/دایرکتوری‌های مبدا
  destinationPath: string;        // مسیر آرشیو خروجی
  format: ArchiveFormat;
}

export interface ExtractParams {
  serverId: string;
  baseDir?: string; // ← جدید
  archivePath: string;
  destinationPath: string;
  stripComponents?: number;
}

// ─── Disk ─────────────────────────────────────────────────────────────────────

export interface DiskUsageParams {
  serverId: string;
  path?: string;
  baseDir?: string; // ← جدید: محاسبه usage فقط در baseDir
}

// ─── Response Wrappers ────────────────────────────────────────────────────────

export interface FileManagerResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  code?: FileManagerErrorCode;
}

export type FileManagerErrorCode =
  | 'NOT_FOUND'
  | 'PERMISSION_DENIED'
  | 'ALREADY_EXISTS'
  | 'NOT_EMPTY'
  | 'INVALID_PATH'
  | 'SSH_ERROR'
  | 'TIMEOUT'
  | 'UNKNOWN';
