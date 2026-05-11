import path from 'path';

// ─── Errors ───────────────────────────────────────────────────────────────────

export class InvalidPathError extends Error {
  constructor(
    public readonly inputPath: string,
    reason: string
  ) {
    super(`Invalid path "${inputPath}": ${reason}`);
    this.name = 'InvalidPathError';
  }
}

// ─── Constants ────────────────────────────────────────────────────────────────

// کاراکترهای مجاز نیستند (shell injection prevention)
const FORBIDDEN_PATTERN = /[;&|`$(){}[\]<>\\!]/;

// ─── Core Functions ───────────────────────────────────────────────────────────

/**
 * بررسی و normalize کردن مسیر POSIX
 * از Path Traversal و Shell Injection جلوگیری می‌کند
 *
 * @param inputPath - مسیر ورودی از کاربر
 * @param baseDir   - دایرکتوری پایه مجاز (اختیاری)
 * @returns مسیر normalize شده و امن
 * @throws InvalidPathError
 */
export function resolveSafePath(inputPath: string, baseDir?: string): string {
  if (!inputPath || typeof inputPath !== 'string') {
    throw new InvalidPathError(String(inputPath), 'path must be a non-empty string');
  }

  // بررسی کاراکترهای خطرناک Shell
  if (FORBIDDEN_PATTERN.test(inputPath)) {
    throw new InvalidPathError(inputPath, 'path contains forbidden characters');
  }

  // Normalize با path.posix (مسیرهای Linux/Unix)
  const normalized = path.posix.normalize(inputPath);

  // جلوگیری از Path Traversal
  if (normalized.includes('..')) {
    throw new InvalidPathError(inputPath, 'path traversal detected');
  }

  // باید با / شروع شود (absolute path)
  if (!normalized.startsWith('/')) {
    throw new InvalidPathError(inputPath, 'path must be absolute (start with /)');
  }

  // اگر baseDir تعریف شده، بررسی می‌کنیم مسیر داخل آن باشد
  if (baseDir) {
    const safeBase = path.posix.normalize(baseDir);

    if (normalized === '/') {
      return safeBase;
    }

    // اضافه کردن / انتها برای جلوگیری از مشکل prefix مشابه
    const baseWithSlash = safeBase.endsWith('/') ? safeBase : `${safeBase}/`;

    if (normalized !== safeBase && !normalized.startsWith(baseWithSlash)) {
      throw new InvalidPathError(
        inputPath,
        `path is outside the allowed base directory "${baseDir}"`
      );
    }
  }

  return normalized;
}

/**
 * اعتبارسنجی نام فایل (بدون مسیر)
 * برای عملیات create/rename استفاده می‌شود
 */
export function validateFileName(name: string): string {
  if (!name || typeof name !== 'string') {
    throw new InvalidPathError(name, 'filename must be non-empty');
  }

  if (name.includes('/') || name.includes('\0')) {
    throw new InvalidPathError(name, 'filename cannot contain / or null character');
  }

  if (name === '.' || name === '..') {
    throw new InvalidPathError(name, 'filename cannot be . or ..');
  }

  if (FORBIDDEN_PATTERN.test(name)) {
    throw new InvalidPathError(name, 'filename contains forbidden characters');
  }

  if (name.length > 255) {
    throw new InvalidPathError(name, 'filename too long (max 255 characters)');
  }

  return name;
}

/**
 * ترکیب ایمن مسیر پایه و نام فایل
 */
export function joinSafePath(...segments: string[]): string {
  const joined = path.posix.join(...segments);
  return resolveSafePath(joined);
}

/**
 * escape کردن مسیر برای استفاده در Shell Command
 * از single-quote escaping استفاده می‌کند
 */
export function escapeShellPath(filePath: string): string {
  // single quotes را با '\'' جایگزین کن
  return `'${filePath.replace(/'/g, "'\\''")}'`;
}

/**
 * استخراج نام فایل از مسیر کامل
 */
export function getFileName(filePath: string): string {
  return path.posix.basename(filePath);
}

/**
 * استخراج دایرکتوری والد از مسیر کامل
 */
export function getParentDir(filePath: string): string {
  return path.posix.dirname(filePath);
}
