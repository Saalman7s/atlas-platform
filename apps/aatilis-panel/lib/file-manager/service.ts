import { SFTPClient } from '../sftp-client';
import { executeSSHCommand, SSHConnectionConfig } from '../ssh-client';
import {
  resolveSafePath,
  escapeShellPath,
  InvalidPathError,
} from './path';
import {
  FileEntry,
  FileType,
  DiskUsage,
  ListDirectoryParams,
  ReadFileParams,
  WriteFileParams,
  CreateDirectoryParams,
  DeleteParams,
  RenameParams,
  CopyParams,
  MoveParams,
  ChmodParams,
  ChownParams,
  BulkOperationParams,
  BulkOperationResult,
  SearchParams,
  SearchResult,
  CompressParams,
  ExtractParams,
  DiskUsageParams,
  FileManagerErrorCode,
} from './types';

// ─── Errors ───────────────────────────────────────────────────────────────────

export class FileManagerError extends Error {
  constructor(
    message: string,
    public readonly code: FileManagerErrorCode,
    public readonly cause?: Error
  ) {
    super(message);
    this.name = 'FileManagerError';
  }
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function mapErrorCode(err: unknown): FileManagerErrorCode {
  const msg = (err instanceof Error ? err.message : String(err)).toLowerCase();

  if (msg.includes('no such file') || msg.includes('not found')) return 'NOT_FOUND';
  if (msg.includes('permission denied') || msg.includes('eacces')) return 'PERMISSION_DENIED';
  if (msg.includes('already exists') || msg.includes('eexist')) return 'ALREADY_EXISTS';
  if (msg.includes('not empty') || msg.includes('enotempty')) return 'NOT_EMPTY';
  if (msg.includes('invalid path') || msg.includes('path traversal')) return 'INVALID_PATH';
  if (msg.includes('timeout')) return 'TIMEOUT';
  if (msg.includes('ssh') || msg.includes('sftp')) return 'SSH_ERROR';

  return 'UNKNOWN';
}

function modeToOctal(mode: number): string {
  return (mode & 0o777).toString(8).padStart(3, '0');
}

function parseModeString(mode: unknown): number {
  const s = String(mode ?? '644');
  const parsed = parseInt(s, 8);
  if (isNaN(parsed) || parsed < 0 || parsed > 0o7777) {
    throw new Error(`Invalid mode: ${mode}`);
  }
  return parsed;
}

// ─── FileManagerService ───────────────────────────────────────────────────────

/**
 * Web server user that should own created files/directories.
 * Commands that create files are run as this user via `sudo -u` so that
 * the web server can always access them regardless of the SSH login user.
 */
const WEB_USER = 'www';

export class FileManagerService {
  private readonly sftp: SFTPClient;

  constructor(private readonly sshConfig: SSHConnectionConfig) {
    this.sftp = new SFTPClient(sshConfig);
  }

  // ─── Private: SSH exec helper ──────────────────────────────────────────

  private async exec(
    command: string,
    options: { timeout?: number } = {}
  ): Promise<{ stdout: string; stderr: string; exitCode: number }> {
    return executeSSHCommand(this.sshConfig, command, options);
  }

  /**
   * Run a file-creating command as WEB_USER so that new files/dirs are owned
   * by the web server user instead of the SSH login user (root).
   */
  private async execAsWebUser(
    command: string,
    options: { timeout?: number } = {}
  ): Promise<{ stdout: string; stderr: string; exitCode: number }> {
    return this.exec(`sudo -u ${WEB_USER} ${command}`, options);
  }

  // ─── List Directory ────────────────────────────────────────────────────

  async listDirectory(params: ListDirectoryParams): Promise<FileEntry[]> {
    const safePath = resolveSafePath(params.path, params.baseDir);

    try {
      const entries = await this.sftp.listDirectory(safePath);

      let files: FileEntry[] = entries
        .filter((e) => params.showHidden !== false || !e.name.startsWith('.'))
        .map((e) => {
          let type: FileType = 'unknown';
          if (e.stats.isDirectory) type = 'directory';
          else if (e.stats.isFile) type = 'file';
          else if (e.stats.isSymlink) type = 'symlink';

          return {
            name: e.name,
            path: e.path,
            type,
            size: e.stats.size,
            modifiedAt: e.stats.modifiedAt.toISOString(),
            permissions: modeToOctal(e.stats.mode),
            owner: { uid: e.stats.uid, gid: e.stats.gid },
          };
        });

      // Sort
      const sortBy = params.sortBy ?? 'name';
      const sortOrder = params.sortOrder ?? 'asc';
      const dir = sortOrder === 'asc' ? 1 : -1;

      files.sort((a, b) => {
        if (a.type === 'directory' && b.type !== 'directory') return -1;
        if (a.type !== 'directory' && b.type === 'directory') return 1;

        switch (sortBy) {
          case 'size':
            return dir * (a.size - b.size);
          case 'modifiedAt':
            return dir * (new Date(a.modifiedAt).getTime() - new Date(b.modifiedAt).getTime());
          case 'type':
            return dir * a.type.localeCompare(b.type);
          default:
            return dir * a.name.localeCompare(b.name, 'en', { sensitivity: 'base' });
        }
      });

      return files;
    } catch (err) {
      if (err instanceof InvalidPathError) {
        throw new FileManagerError(err.message, 'INVALID_PATH', err);
      }
      throw new FileManagerError(
        `Failed to list directory "${params.path}": ${(err as Error).message}`,
        mapErrorCode(err),
        err as Error
      );
    }
  }

  // ─── Read File ─────────────────────────────────────────────────────────

  async readFile(params: ReadFileParams): Promise<string> {
    const safePath = resolveSafePath(params.path, params.baseDir);
    const encoding = params.encoding ?? 'utf8';

    try {
      const buffer = await this.sftp.readFile(safePath);

      if (encoding === 'base64') return buffer.toString('base64');
      if (encoding === 'binary') return buffer.toString('binary');
      return buffer.toString('utf8');
    } catch (err) {
      throw new FileManagerError(
        `Failed to read file "${params.path}": ${(err as Error).message}`,
        mapErrorCode(err),
        err as Error
      );
    }
  }

  // ─── Write File ────────────────────────────────────────────────────────

  async writeFile(params: WriteFileParams): Promise<void> {
    const safePath = resolveSafePath(params.path, params.baseDir);
    const encoding = params.encoding ?? 'utf8';

    try {
      // ایجاد دایرکتوری‌های والد اگر نیاز بود — به نام WEB_USER
      if (params.createDirs) {
        const parentDir = safePath.substring(0, safePath.lastIndexOf('/')) || '/';
        resolveSafePath(parentDir, params.baseDir);
        const escaped = escapeShellPath(parentDir);
        const result = await this.execAsWebUser(`mkdir -p ${escaped}`);
        if (result.exitCode !== 0) {
          throw new Error(result.stderr || 'mkdir failed');
        }
      }

      const buffer =
        encoding === 'base64'
          ? Buffer.from(params.content, 'base64')
          : Buffer.from(params.content, 'utf8');

      // نوشتن مستقیم با SFTP فرض می‌کرد کاربر SSH همیشه root است (کامنت قبلی
      // اشتباه می‌گفت "SSH session (root)")؛ وقتی کاربر SSH فقط sudo دارد نه
      // خودِ root (مثل این محیط dev)، نوشتن مستقیم روی مسیرهای متعلق به
      // WEB_USER (رایج برای فایل‌های سایت واقعی) با Permission denied fail
      // می‌شد. حالا مثل بقیه‌ی عملیات‌ها از execAsWebUser استفاده می‌کنیم؛
      // محتوا به‌صورت base64 پاس داده می‌شود تا کاراکترهای خاص مشکلی نسازند.
      const escaped = escapeShellPath(safePath);
      const base64Content = buffer.toString('base64');
      const command = `echo '${base64Content}' | base64 -d | sudo -u ${WEB_USER} tee ${escaped} > /dev/null`;
      const result = await this.exec(command, { timeout: 60000 });
      if (result.exitCode !== 0) {
        throw new Error(result.stderr || 'write failed');
      }
    } catch (err) {
      throw new FileManagerError(
        `Failed to write file "${params.path}": ${(err as Error).message}`,
        mapErrorCode(err),
        err as Error
      );
    }
  }

  // ─── Create Directory ──────────────────────────────────────────────────

  async createDirectory(params: CreateDirectoryParams): Promise<void> {
    const safePath = resolveSafePath(params.path, params.baseDir);

    try {
      if (params.recursive) {
        // ساخت دایرکتوری به نام WEB_USER
        const escaped = escapeShellPath(safePath);
        const result = await this.execAsWebUser(`mkdir -p ${escaped}`);
        if (result.exitCode !== 0) {
          throw new Error(result.stderr || 'mkdir failed');
        }
      } else {
        // SFTP mkdir از SSH session (root) انجام میشه، بعدش chown می‌زنیم
        await this.sftp.makeDirectory(safePath, { mode: 0o755 });
        const escaped = escapeShellPath(safePath);
        await this.exec(`chown ${WEB_USER}:${WEB_USER} ${escaped}`);
      }
    } catch (err) {
      throw new FileManagerError(
        `Failed to create directory "${params.path}": ${(err as Error).message}`,
        mapErrorCode(err),
        err as Error
      );
    }
  }

  // ─── Delete ────────────────────────────────────────────────────────────
  // حذف نیازی به تغییر ownership نداره — root می‌تونه همه چیز رو حذف کنه

  async delete(params: DeleteParams): Promise<void> {
    const safePath = resolveSafePath(params.path, params.baseDir);

    try {
      if (params.recursive) {
        const escaped = escapeShellPath(safePath);
        const result = await this.exec(`rm -rf ${escaped}`);
        if (result.exitCode !== 0) {
          throw new Error(result.stderr || 'rm failed');
        }
      } else {
        const stats = await this.sftp.getStats(safePath);
        if (stats.isDirectory) {
          await this.sftp.removeDirectory(safePath);
        } else {
          await this.sftp.deleteFile(safePath);
        }
      }
    } catch (err) {
      throw new FileManagerError(
        `Failed to delete "${params.path}": ${(err as Error).message}`,
        mapErrorCode(err),
        err as Error
      );
    }
  }

  // ─── Rename ────────────────────────────────────────────────────────────
  // rename فقط inode رو جابجا می‌کنه، ownership عوض نمیشه

  async rename(params: RenameParams): Promise<void> {
    const safeSrc = resolveSafePath(params.oldPath, params.baseDir);
    const safeDst = resolveSafePath(params.newPath, params.baseDir);

    try {
      await this.sftp.rename(safeSrc, safeDst);
    } catch (err) {
      throw new FileManagerError(
        `Failed to rename "${params.oldPath}" to "${params.newPath}": ${(err as Error).message}`,
        mapErrorCode(err),
        err as Error
      );
    }
  }

  // ─── Copy ──────────────────────────────────────────────────────────────

  async copy(params: CopyParams): Promise<void> {
    const safeSrc = resolveSafePath(params.sourcePath, params.baseDir);
    const safeDst = resolveSafePath(params.destinationPath, params.baseDir);

    try {
      const srcEscaped = escapeShellPath(safeSrc);
      const dstEscaped = escapeShellPath(safeDst);

      if (!params.overwrite) {
        const checkResult = await this.exec(
          `test -e ${dstEscaped} && echo EXISTS || echo NOTEXIST`
        );
        if (checkResult.stdout.trim() === 'EXISTS') {
          throw new FileManagerError(
            `Destination already exists: "${params.destinationPath}"`,
            'ALREADY_EXISTS'
          );
        }
      }

      // کپی به نام WEB_USER تا فایل‌های مقصد owner درست داشته باشن
      // نکته: -p (preserve) حذف شد چون ownership مبدا رو کپی می‌کرد
      const result = await this.execAsWebUser(`cp -r ${srcEscaped} ${dstEscaped}`);
      if (result.exitCode !== 0) {
        throw new Error(result.stderr || 'cp failed');
      }
    } catch (err) {
      if (err instanceof FileManagerError) throw err;
      throw new FileManagerError(
        `Failed to copy "${params.sourcePath}" to "${params.destinationPath}": ${(err as Error).message}`,
        mapErrorCode(err),
        err as Error
      );
    }
  }

  // ─── Move ──────────────────────────────────────────────────────────────
  // mv فقط inode رو جابجا می‌کنه، ownership عوض نمیشه — نیازی به تغییر نیست

  async move(params: MoveParams): Promise<void> {
    const safeSrc = resolveSafePath(params.sourcePath, params.baseDir);
    const safeDst = resolveSafePath(params.destinationPath, params.baseDir);

    try {
      const srcEscaped = escapeShellPath(safeSrc);
      const dstEscaped = escapeShellPath(safeDst);

      const mvFlags = params.overwrite ? '' : '-n';
      const result = await this.exec(`mv ${mvFlags} ${srcEscaped} ${dstEscaped}`);

      if (result.exitCode !== 0) {
        throw new Error(result.stderr || 'mv failed');
      }
    } catch (err) {
      throw new FileManagerError(
        `Failed to move "${params.sourcePath}" to "${params.destinationPath}": ${(err as Error).message}`,
        mapErrorCode(err),
        err as Error
      );
    }
  }

  // ─── Chmod ─────────────────────────────────────────────────────────────

  async chmod(params: ChmodParams): Promise<void> {
    const safePath = resolveSafePath(params.path, params.baseDir);
    const mode = parseModeString(params.mode);

    try {
      if (params.recursive) {
        const escaped = escapeShellPath(safePath);
        const result = await this.exec(
          `chmod -R ${mode.toString(8)} ${escaped}`
        );
        if (result.exitCode !== 0) {
          throw new Error(result.stderr || 'chmod failed');
        }
      } else {
        await this.sftp.changeMode(safePath, mode);
      }
    } catch (err) {
      throw new FileManagerError(
        `Failed to chmod "${params.path}": ${(err as Error).message}`,
        mapErrorCode(err),
        err as Error
      );
    }
  }

  // ─── Chown ─────────────────────────────────────────────────────────────

  async chown(params: ChownParams): Promise<void> {
    const safePath = resolveSafePath(params.path, params.baseDir);
    const escaped = escapeShellPath(safePath);

    try {
      const flags = params.recursive ? '-R' : '';
      const result = await this.exec(
        `chown ${flags} ${params.owner} ${escaped}`
      );
      if (result.exitCode !== 0) {
        throw new Error(result.stderr || 'chown failed');
      }
    } catch (err) {
      throw new FileManagerError(
        `Failed to chown "${params.path}": ${(err as Error).message}`,
        mapErrorCode(err),
        err as Error
      );
    }
  }

  // ─── Bulk Operations ───────────────────────────────────────────────────

  async bulkOperation(params: BulkOperationParams): Promise<BulkOperationResult> {
    const result: BulkOperationResult = {
      total: params.paths.length,
      succeeded: 0,
      failed: 0,
      errors: [],
    };

    for (const filePath of params.paths) {
      try {
        switch (params.operation) {
          case 'delete':
            await this.delete({
              serverId: params.serverId,
              path: filePath,
              baseDir: params.baseDir,
              recursive: params.recursive,
            });
            break;

          case 'move':
            if (!params.destination) throw new Error('destination required for move');
            await this.move({
              serverId: params.serverId,
              sourcePath: filePath,
              destinationPath: `${params.destination}/${filePath.split('/').pop()}`,
              baseDir: params.baseDir,
            });
            break;

          case 'copy':
            if (!params.destination) throw new Error('destination required for copy');
            await this.copy({
              serverId: params.serverId,
              sourcePath: filePath,
              destinationPath: `${params.destination}/${filePath.split('/').pop()}`,
              baseDir: params.baseDir,
            });
            break;

          case 'chmod':
            if (!params.mode) throw new Error('mode required for chmod');
            await this.chmod({
              serverId: params.serverId,
              path: filePath,
              mode: params.mode,
              baseDir: params.baseDir,
              recursive: params.recursive,
            });
            break;

          case 'chown':
            if (!params.owner) throw new Error('owner required for chown');
            await this.chown({
              serverId: params.serverId,
              path: filePath,
              owner: params.owner,
              baseDir: params.baseDir,
              recursive: params.recursive,
            });
            break;
        }

        result.succeeded++;
      } catch (err) {
        result.failed++;
        result.errors.push({
          path: filePath,
          error: (err as Error).message,
        });
      }
    }

    return result;
  }

  // ─── Search ────────────────────────────────────────────────────────────

  async search(params: SearchParams): Promise<SearchResult[]> {
    const safePath = resolveSafePath(params.searchPath, params.baseDir);
    const escaped = escapeShellPath(safePath);

    try {
      const parts: string[] = [`find ${escaped}`];

      if (params.maxDepth !== undefined) {
        parts.push(`-maxdepth ${params.maxDepth}`);
      }

      if (params.type === 'file') parts.push('-type f');
      else if (params.type === 'directory') parts.push('-type d');

      if (params.pattern) {
        const escapedPattern = params.pattern.replace(/'/g, "'\\''");
        if (params.useRegex) {
          parts.push(`-regex '.*${escapedPattern}.*'`);
        } else if (params.caseSensitive === false) {
          parts.push(`-iname '*${escapedPattern}*'`);
        } else {
          parts.push(`-name '*${escapedPattern}*'`);
        }
      }

      parts.push(`-printf '%p|%y|%s|%T@\\n'`);

      const maxResults = params.maxResults ?? 500;
      const command = `${parts.join(' ')} 2>/dev/null | head -${maxResults}`;

      const { stdout, exitCode } = await this.exec(command, { timeout: 60000 });

      if (exitCode !== 0 && !stdout) {
        return [];
      }

      return stdout
        .split('\n')
        .filter(Boolean)
        .map((line): SearchResult | null => {
          const [filePath, typeChar, sizeStr, mtimeStr] = line.split('|');
          if (!filePath) return null;

          let type: FileType = 'unknown';
          if (typeChar === 'f') type = 'file';
          else if (typeChar === 'd') type = 'directory';
          else if (typeChar === 'l') type = 'symlink';

          return {
            path: filePath,
            name: filePath.split('/').pop() ?? '',
            type,
            size: parseInt(sizeStr ?? '0', 10) || 0,
            modifiedAt: new Date(
              parseFloat(mtimeStr ?? '0') * 1000
            ).toISOString(),
          };
        })
        .filter((r): r is SearchResult => r !== null);
    } catch (err) {
      throw new FileManagerError(
        `Search failed in "${params.searchPath}": ${(err as Error).message}`,
        mapErrorCode(err),
        err as Error
      );
    }
  }

  // ─── Archive / Compress ────────────────────────────────────────────────

  async compress(params: CompressParams): Promise<void> {
    const safeDst = resolveSafePath(params.destinationPath, params.baseDir);
    const safePaths = params.paths.map((p) => resolveSafePath(p, params.baseDir));

    try {
      const dstEscaped = escapeShellPath(safeDst);
      const archiveBaseDir = safePaths
        .map((safePath) => safePath.substring(0, safePath.lastIndexOf('/')) || '/')
        .reduce((shared, current) => {
          const sharedParts = shared.split('/').filter(Boolean);
          const currentParts = current.split('/').filter(Boolean);
          const commonParts: string[] = [];

          for (let index = 0; index < Math.min(sharedParts.length, currentParts.length); index += 1) {
            if (sharedParts[index] !== currentParts[index]) break;
            commonParts.push(sharedParts[index]);
          }

          return commonParts.length ? `/${commonParts.join('/')}` : '/';
        });

      const baseDirEscaped = escapeShellPath(archiveBaseDir);
      const relativePaths = safePaths.map((safePath) => {
        if (safePath === archiveBaseDir) return '.';

        const prefix = archiveBaseDir === '/' ? '/' : `${archiveBaseDir}/`;
        if (!safePath.startsWith(prefix)) {
          throw new Error(`Path is outside archive base directory: ${safePath}`);
        }

        return safePath.slice(prefix.length);
      });
      const srcEscaped = relativePaths.map(escapeShellPath).join(' ');

      let command: string;
      switch (params.format) {
        case 'tar.gz':
          command = `tar -czf ${dstEscaped} -C ${baseDirEscaped} ${srcEscaped}`;
          break;
        case 'tar.bz2':
          command = `tar -cjf ${dstEscaped} -C ${baseDirEscaped} ${srcEscaped}`;
          break;
        case 'tar':
          command = `tar -cf ${dstEscaped} -C ${baseDirEscaped} ${srcEscaped}`;
          break;
        case 'zip':
          command = `cd ${baseDirEscaped} && zip -r ${dstEscaped} ${srcEscaped}`;
          break;
        default:
          throw new Error(`Unsupported format: ${params.format}`);
      }

      // فایل آرشیو به نام WEB_USER ساخته میشه
      const result = await this.execAsWebUser(command, { timeout: 120000 });
      if (result.exitCode !== 0) {
        throw new Error(result.stderr || 'compression failed');
      }
    } catch (err) {
      throw new FileManagerError(
        `Compression failed: ${(err as Error).message}`,
        mapErrorCode(err),
        err as Error
      );
    }
  }

  async extract(params: ExtractParams): Promise<void> {
    const safeSrc = resolveSafePath(params.archivePath, params.baseDir);
    const safeDst = resolveSafePath(params.destinationPath, params.baseDir);

    try {
      const srcEscaped = escapeShellPath(safeSrc);
      const dstEscaped = escapeShellPath(safeDst);

      // ساخت دایرکتوری مقصد به نام WEB_USER
      const mkdirResult = await this.execAsWebUser(`mkdir -p ${dstEscaped}`);
      if (mkdirResult.exitCode !== 0) {
        throw new Error(mkdirResult.stderr || 'mkdir failed');
      }

      const archiveName = safeSrc.toLowerCase();
      const stripFlag =
        params.stripComponents !== undefined
          ? `--strip-components=${params.stripComponents}`
          : '';

      let command: string;
      if (archiveName.endsWith('.tar.gz') || archiveName.endsWith('.tgz')) {
        command = `tar -xzf ${srcEscaped} -C ${dstEscaped} ${stripFlag}`;
      } else if (archiveName.endsWith('.tar.bz2') || archiveName.endsWith('.tbz2')) {
        command = `tar -xjf ${srcEscaped} -C ${dstEscaped} ${stripFlag}`;
      } else if (archiveName.endsWith('.tar')) {
        command = `tar -xf ${srcEscaped} -C ${dstEscaped} ${stripFlag}`;
      } else if (archiveName.endsWith('.zip')) {
        command = `unzip -o ${srcEscaped} -d ${dstEscaped}`;
      } else {
        throw new Error(
          `Cannot determine archive format for: ${params.archivePath}`
        );
      }

      // extract به نام WEB_USER تا فایل‌های خروجی owner درست داشته باشن
      const result = await this.execAsWebUser(command, { timeout: 120000 });
      if (result.exitCode !== 0) {
        throw new Error(result.stderr || 'extraction failed');
      }
    } catch (err) {
      throw new FileManagerError(
        `Extraction failed: ${(err as Error).message}`,
        mapErrorCode(err),
        err as Error
      );
    }
  }

  // ─── Disk Usage ────────────────────────────────────────────────────────

  async getDiskUsage(params: DiskUsageParams): Promise<DiskUsage> {
    const targetPath = params.path ?? '/';
    const safePath = resolveSafePath(targetPath, params.baseDir);
    const escaped = escapeShellPath(safePath);

    try {
      const { stdout, exitCode } = await this.exec(
        `df -B1 --output=size,used,avail,pcent,target ${escaped} 2>/dev/null | tail -1`
      );

      if (exitCode !== 0 || !stdout.trim()) {
        throw new Error('df command failed');
      }

      const parts = stdout.trim().split(/\s+/);
      const total = parseInt(parts[0] ?? '0', 10) || 0;
      const used = parseInt(parts[1] ?? '0', 10) || 0;
      const available = parseInt(parts[2] ?? '0', 10) || 0;
      const usedPercent = parseFloat((parts[3] ?? '0%').replace('%', '')) || 0;
      const mountPoint = parts[4] ?? '/';

      return { total, used, available, usedPercent, mountPoint };
    } catch (err) {
      throw new FileManagerError(
        `Failed to get disk usage: ${(err as Error).message}`,
        mapErrorCode(err),
        err as Error
      );
    }
  }
}
