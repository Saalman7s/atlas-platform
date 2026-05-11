import { FileManagerService } from './service';
import { getServerConfig } from '../server-config';
import { resolvePrivateKey } from '../ssh-client';
import type { SSHConnectionConfig } from '../ssh-client';

// ─── Cache ─────────────────────────────────────────────────────────────────────

const serviceCache = new Map<string, FileManagerService>();

/**
 * دریافت یا ساخت نمونه FileManagerService برای یک سرور
 * از cache استفاده می‌کند تا از ساخت مکرر جلوگیری شود
 */
export async function getFileManagerService(
  serverId: string
): Promise<FileManagerService> {
  if (serviceCache.has(serverId)) {
    return serviceCache.get(serverId)!;
  }

  const serverConfig = await getServerConfig(serverId);

  const sshConfig: SSHConnectionConfig = {
    host: serverConfig.host,
    port: serverConfig.port ?? 22,
    username: serverConfig.username,
    privateKey: resolvePrivateKey(serverConfig.privateKeyContent),
    passphrase: serverConfig.passphrase,
  };

  const service = new FileManagerService(sshConfig);
  serviceCache.set(serverId, service);

  return service;
}

// ─── Re-exports ───────────────────────────────────────────────────────────────

export { FileManagerService } from './service';
export { FileManagerError } from './service';
export { resolveSafePath, validateFileName, escapeShellPath } from './path';
export { InvalidPathError } from './path';
export type * from './types';
