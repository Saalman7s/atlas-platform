/**
 * Backup Service — پشتیبان‌گیری و بازیابی واقعی سایت
 *
 * جریان کار:
 * 1. روی سرور (SSH) فایل‌ها را tar می‌کنیم و/یا دیتابیس را mysqldump می‌کنیم
 *    داخل یک مسیر موقت روی خود سرور
 * 2. محتوای همان فایل موقت را با SFTP به‌صورت Buffer می‌خوانیم
 * 3. روی MinIO/S3 آپلود می‌کنیم (bucket از env، کلید: backups/<siteId>/<file>)
 * 4. فایل موقت روی سرور پاک می‌شود
 *
 * Restore دقیقاً برعکس: از S3 دانلود → آپلود موقت به سرور → SSH استخراج/ایمپورت
 */

import { getServerConfig } from '@/lib/server-config';
import { executeSSHCommand } from '@/lib/ssh-client';
import { SFTPClient } from '@/lib/sftp-client';
import { getS3ClientInstance } from '@/lib/s3-client';

const REMOTE_TMP_DIR = '/tmp/aatilis-backups';

function getBucket(): string {
  return process.env.MINIO_BUCKET || process.env.AATILIS_MINIO_BUCKET || 'aatilis-assets';
}

function getWwwRoot(): string {
  return process.env.AAPANEL_WWWROOT ?? '/www/wwwroot';
}

interface BackupSiteInput {
  id: string;
  aaPanelSiteName: string;
  dbName: string;
  dbUser: string;
  dbPassword: string;
  serverId: string | null;
}

export interface CreateBackupResult {
  success: boolean;
  s3Key?: string;
  s3Bucket?: string;
  sizeMB?: number;
  error?: string;
}

export async function createBackup(
  site: BackupSiteInput,
  type: 'FULL' | 'FILES' | 'DATABASE',
): Promise<CreateBackupResult> {
  try {
    const sshConfig = await getServerConfig(site.serverId ?? 'dev-server');
    if (!sshConfig.privateKeyContent) {
      return { success: false, error: 'SSH private key not configured for this server' };
    }
    const ssh = {
      host: sshConfig.host,
      port: sshConfig.port,
      username: sshConfig.username,
      privateKey: sshConfig.privateKeyContent,
    };

    const timestamp = Date.now();
    const sitePath = `${getWwwRoot()}/${site.aaPanelSiteName}`;
    const remoteFileName = `${site.id}-${type.toLowerCase()}-${timestamp}.tar.gz`;
    const remotePath = `${REMOTE_TMP_DIR}/${remoteFileName}`;

    await executeSSHCommand(ssh, `mkdir -p ${REMOTE_TMP_DIR}`, { retries: 1 });

    if (type === 'FILES') {
      const result = await executeSSHCommand(
        ssh,
        `tar -czf ${remotePath} -C ${sitePath} . 2>&1`,
        { timeout: 120_000, retries: 1 },
      );
      if (result.exitCode !== 0) {
        return { success: false, error: `tar failed: ${result.stdout || result.stderr}` };
      }
    } else if (type === 'DATABASE') {
      const sqlPath = remotePath.replace(/\.tar\.gz$/, '.sql');
      const dumpResult = await executeSSHCommand(
        ssh,
        // مهم: 2>&1 اینجا نباید باشه — چون stdout به فایل ریدایرکت شده،
        // "cmd > file 2>&1" باعث می‌شه stderr (شامل هشدار deprecation خود
        // mysqldump) هم داخل فایل SQL نوشته بشه و dump رو خراب کنه. stderr
        // به‌صورت جدا توسط executeSSHCommand capture می‌شه، نیازی به merge نیست.
        `mysqldump -u${site.dbUser} -p'${site.dbPassword}' ${site.dbName} > ${sqlPath}`,
        { timeout: 120_000, retries: 1 },
      );
      if (dumpResult.exitCode !== 0) {
        return { success: false, error: `mysqldump failed: ${dumpResult.stderr}` };
      }
      const gzResult = await executeSSHCommand(ssh, `gzip -f ${sqlPath} && mv ${sqlPath}.gz ${remotePath}`, {
        retries: 1,
      });
      if (gzResult.exitCode !== 0) {
        return { success: false, error: `gzip failed: ${gzResult.stdout || gzResult.stderr}` };
      }
    } else {
      // FULL: files + database dump in one archive
      const sqlName = `${site.id}-db-${timestamp}.sql`;
      const dumpResult = await executeSSHCommand(
        ssh,
        // همون دلیل نسخه‌ی DATABASE بالا: بدون 2>&1 تا stderr وارد فایل SQL نشه
        `mysqldump -u${site.dbUser} -p'${site.dbPassword}' ${site.dbName} > ${REMOTE_TMP_DIR}/${sqlName}`,
        { timeout: 120_000, retries: 1 },
      );
      if (dumpResult.exitCode !== 0) {
        return { success: false, error: `mysqldump failed: ${dumpResult.stderr}` };
      }
      const tarResult = await executeSSHCommand(
        ssh,
        `tar -czf ${remotePath} -C ${sitePath} . -C ${REMOTE_TMP_DIR} ${sqlName} 2>&1 && rm -f ${REMOTE_TMP_DIR}/${sqlName}`,
        { timeout: 120_000, retries: 1 },
      );
      if (tarResult.exitCode !== 0) {
        return { success: false, error: `tar failed: ${tarResult.stdout || tarResult.stderr}` };
      }
    }

    const sftp = new SFTPClient(ssh);
    const buffer = await sftp.readFile(remotePath);

    const bucket = getBucket();
    const s3Key = `backups/${site.id}/${remoteFileName}`;
    const minio = getS3ClientInstance();
    await minio.putObject(bucket, s3Key, buffer, buffer.length, {
      'Content-Type': 'application/gzip',
    });

    await executeSSHCommand(ssh, `rm -f ${remotePath}`, { retries: 1 });

    return {
      success: true,
      s3Key,
      s3Bucket: bucket,
      sizeMB: Math.max(1, Math.round(buffer.length / (1024 * 1024))),
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown backup error',
    };
  }
}

export interface RestoreBackupResult {
  success: boolean;
  error?: string;
}

export async function restoreBackup(
  site: BackupSiteInput,
  backup: { type: 'FULL' | 'FILES' | 'DATABASE'; s3Key: string; s3Bucket: string },
): Promise<RestoreBackupResult> {
  try {
    const sshConfig = await getServerConfig(site.serverId ?? 'dev-server');
    if (!sshConfig.privateKeyContent) {
      return { success: false, error: 'SSH private key not configured for this server' };
    }
    const ssh = {
      host: sshConfig.host,
      port: sshConfig.port,
      username: sshConfig.username,
      privateKey: sshConfig.privateKeyContent,
    };

    const minio = getS3ClientInstance();
    const stream = await minio.getObject(backup.s3Bucket, backup.s3Key);
    const chunks: Buffer[] = [];
    for await (const chunk of stream) {
      chunks.push(chunk as Buffer);
    }
    const buffer = Buffer.concat(chunks);

    const sitePath = `${getWwwRoot()}/${site.aaPanelSiteName}`;
    const remotePath = `${REMOTE_TMP_DIR}/restore-${Date.now()}.tar.gz`;

    await executeSSHCommand(ssh, `mkdir -p ${REMOTE_TMP_DIR}`, { retries: 1 });

    const sftp = new SFTPClient(ssh);
    await sftp.writeFile(remotePath, buffer);

    if (backup.type === 'DATABASE') {
      const importResult = await executeSSHCommand(
        ssh,
        `gunzip -c ${remotePath} | mysql -u${site.dbUser} -p'${site.dbPassword}' ${site.dbName} 2>&1`,
        { timeout: 180_000, retries: 1 },
      );
      if (importResult.exitCode !== 0) {
        return { success: false, error: `mysql import failed: ${importResult.stdout || importResult.stderr}` };
      }
    } else {
      // FILES یا FULL: استخراج به مسیر سایت (شامل یک dump.sql اگر FULL بوده)
      const extractResult = await executeSSHCommand(
        ssh,
        `tar -xzf ${remotePath} -C ${sitePath} 2>&1`,
        { timeout: 180_000, retries: 1 },
      );
      if (extractResult.exitCode !== 0) {
        return { success: false, error: `tar extract failed: ${extractResult.stdout || extractResult.stderr}` };
      }

      if (backup.type === 'FULL') {
        const findSql = await executeSSHCommand(
          ssh,
          `find ${sitePath} -maxdepth 1 -name '*.sql' | head -1`,
          { retries: 1 },
        );
        const sqlFile = findSql.stdout.trim();
        if (sqlFile) {
          const importResult = await executeSSHCommand(
            ssh,
            `mysql -u${site.dbUser} -p'${site.dbPassword}' ${site.dbName} < ${sqlFile} && rm -f ${sqlFile}`,
            { timeout: 180_000, retries: 1 },
          );
          if (importResult.exitCode !== 0) {
            return { success: false, error: `mysql import failed: ${importResult.stdout || importResult.stderr}` };
          }
        }
      }
    }

    await executeSSHCommand(ssh, `rm -f ${remotePath}`, { retries: 1 });

    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown restore error',
    };
  }
}
