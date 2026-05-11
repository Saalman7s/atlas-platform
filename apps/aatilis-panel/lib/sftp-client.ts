import {
  SFTPWrapper,
  FileEntry as SSH2FileEntry,
  InputAttributes,
} from 'ssh2';
import { Readable, Writable } from 'stream';
import { getSFTPSession, SSHConnectionConfig } from './ssh-client';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface SFTPFileStats {
  size: number;
  modifiedAt: Date;
  accessedAt: Date;
  uid: number;
  gid: number;
  mode: number;
  isDirectory: boolean;
  isFile: boolean;
  isSymlink: boolean;
}

export interface SFTPDirectoryEntry {
  name: string;
  path: string;
  stats: SFTPFileStats;
  longname: string; // ls -l format
}

// ─── SFTPClient Class ─────────────────────────────────────────────────────────

export class SFTPClient {
  constructor(private readonly config: SSHConnectionConfig) {}

  /**
   * هلپر: گرفتن Session و اجرای عملیات
   */
  private async withSFTP<T>(
    operation: (sftp: SFTPWrapper) => Promise<T>
  ): Promise<T> {
    const { sftp, release } = await getSFTPSession(this.config);
    try {
      return await operation(sftp);
    } finally {
      release();
    }
  }

  // ─── Directory Operations ────────────────────────────────────────────────

  async listDirectory(remotePath: string): Promise<SFTPDirectoryEntry[]> {
    return this.withSFTP((sftp) =>
      new Promise((resolve, reject) => {
        sftp.readdir(remotePath, (err, list) => {
          if (err) {
            reject(new Error(`Cannot list directory "${remotePath}": ${err.message}`));
            return;
          }

          const entries: SFTPDirectoryEntry[] = list.map((item: SSH2FileEntry) =>
            this.mapFileEntry(item, remotePath)
          );

          resolve(entries);
        });
      })
    );
  }

  async makeDirectory(
    remotePath: string,
    attrs?: InputAttributes
  ): Promise<void> {
    return this.withSFTP((sftp) =>
      new Promise((resolve, reject) => {
        sftp.mkdir(remotePath, attrs ?? {}, (err) => {
          if (err) {
            reject(new Error(`Cannot create directory "${remotePath}": ${err.message}`));
            return;
          }
          resolve();
        });
      })
    );
  }

  async removeDirectory(remotePath: string): Promise<void> {
    return this.withSFTP((sftp) =>
      new Promise((resolve, reject) => {
        sftp.rmdir(remotePath, (err) => {
          if (err) {
            reject(new Error(`Cannot remove directory "${remotePath}": ${err.message}`));
            return;
          }
          resolve();
        });
      })
    );
  }

  // ─── File Operations ─────────────────────────────────────────────────────

  async readFile(remotePath: string): Promise<Buffer> {
    return this.withSFTP((sftp) =>
      new Promise((resolve, reject) => {
        const chunks: Buffer[] = [];

        const readStream = sftp.createReadStream(remotePath, {
          flags: 'r',
          encoding: undefined,
          autoClose: true,
        });

        readStream
          .on('data', (chunk: Buffer) => chunks.push(chunk))
          .on('end', () => resolve(Buffer.concat(chunks)))
          .on('error', (err: Error) =>
            reject(new Error(`Cannot read file "${remotePath}": ${err.message}`))
          );
      })
    );
  }

  async writeFile(
    remotePath: string,
    content: Buffer | string
  ): Promise<void> {
    return this.withSFTP((sftp) =>
      new Promise((resolve, reject) => {
        const buffer =
          typeof content === 'string' ? Buffer.from(content, 'utf8') : content;

        const writeStream = sftp.createWriteStream(remotePath, {
          flags: 'w',
          mode: 0o644,
          autoClose: true,
        });

        writeStream
          .on('close', () => resolve())
          .on('error', (err: Error) =>
            reject(new Error(`Cannot write file "${remotePath}": ${err.message}`))
          );

        writeStream.end(buffer);
      })
    );
  }

  async deleteFile(remotePath: string): Promise<void> {
    return this.withSFTP((sftp) =>
      new Promise((resolve, reject) => {
        sftp.unlink(remotePath, (err) => {
          if (err) {
            reject(new Error(`Cannot delete file "${remotePath}": ${err.message}`));
            return;
          }
          resolve();
        });
      })
    );
  }

  async rename(oldPath: string, newPath: string): Promise<void> {
    return this.withSFTP((sftp) =>
      new Promise((resolve, reject) => {
        sftp.rename(oldPath, newPath, (err) => {
          if (err) {
            reject(
              new Error(`Cannot rename "${oldPath}" to "${newPath}": ${err.message}`)
            );
            return;
          }
          resolve();
        });
      })
    );
  }

  async getStats(remotePath: string): Promise<SFTPFileStats> {
    return this.withSFTP((sftp) =>
      new Promise((resolve, reject) => {
        sftp.stat(remotePath, (err, stats) => {
          if (err) {
            reject(new Error(`Cannot stat "${remotePath}": ${err.message}`));
            return;
          }
          resolve(this.mapStats(stats));
        });
      })
    );
  }

  async getLinkStats(remotePath: string): Promise<SFTPFileStats> {
    return this.withSFTP((sftp) =>
      new Promise((resolve, reject) => {
        sftp.lstat(remotePath, (err, stats) => {
          if (err) {
            reject(new Error(`Cannot lstat "${remotePath}": ${err.message}`));
            return;
          }
          resolve(this.mapStats(stats));
        });
      })
    );
  }

  async changeMode(remotePath: string, mode: number): Promise<void> {
    return this.withSFTP((sftp) =>
      new Promise((resolve, reject) => {
        sftp.chmod(remotePath, mode, (err) => {
          if (err) {
            reject(new Error(`Cannot chmod "${remotePath}": ${err.message}`));
            return;
          }
          resolve();
        });
      })
    );
  }

  async changeOwner(
    remotePath: string,
    uid: number,
    gid: number
  ): Promise<void> {
    return this.withSFTP((sftp) =>
      new Promise((resolve, reject) => {
        sftp.chown(remotePath, uid, gid, (err) => {
          if (err) {
            reject(new Error(`Cannot chown "${remotePath}": ${err.message}`));
            return;
          }
          resolve();
        });
      })
    );
  }

  async readLink(remotePath: string): Promise<string> {
    return this.withSFTP((sftp) =>
      new Promise((resolve, reject) => {
        sftp.readlink(remotePath, (err, target) => {
          if (err) {
            reject(new Error(`Cannot readlink "${remotePath}": ${err.message}`));
            return;
          }
          resolve(target);
        });
      })
    );
  }

  // ─── Stream Operations ───────────────────────────────────────────────────

  async createReadStream(remotePath: string): Promise<Readable> {
    const { sftp, release } = await getSFTPSession(this.config);
    const stream = sftp.createReadStream(remotePath);
    stream.on('close', () => release());
    stream.on('error', () => release());
    return stream;
  }

  async createWriteStream(remotePath: string): Promise<Writable> {
    const { sftp, release } = await getSFTPSession(this.config);
    const stream = sftp.createWriteStream(remotePath);
    stream.on('close', () => release());
    stream.on('error', () => release());
    return stream;
  }

  async exists(remotePath: string): Promise<boolean> {
    try {
      await this.getStats(remotePath);
      return true;
    } catch {
      return false;
    }
  }

  // ─── Private Helpers ─────────────────────────────────────────────────────

  private mapFileEntry(
    item: SSH2FileEntry,
    parentPath: string
  ): SFTPDirectoryEntry {
    const fullPath =
      parentPath.endsWith('/') ? `${parentPath}${item.filename}` : `${parentPath}/${item.filename}`;

    return {
      name: item.filename,
      path: fullPath,
      stats: this.mapStats(item.attrs),
      longname: item.longname,
    };
  }

  private mapStats(attrs: {
    size?: number;
    mtime?: number;
    atime?: number;
    uid?: number;
    gid?: number;
    mode?: number;
  }): SFTPFileStats {
    const mode = attrs.mode ?? 0;

    return {
      size: attrs.size ?? 0,
      modifiedAt: new Date((attrs.mtime ?? 0) * 1000),
      accessedAt: new Date((attrs.atime ?? 0) * 1000),
      uid: attrs.uid ?? 0,
      gid: attrs.gid ?? 0,
      mode,
      isDirectory: (mode & 0o170000) === 0o040000,
      isFile: (mode & 0o170000) === 0o100000,
      isSymlink: (mode & 0o170000) === 0o120000,
    };
  }
}
