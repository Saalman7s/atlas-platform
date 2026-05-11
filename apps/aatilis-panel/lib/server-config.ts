import prisma from '@/lib/prisma';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface ServerConfig {
  id: string;
  name: string;
  host: string;
  port: number;
  username: string;
  privateKeyContent?: string; // محتوای کلید (اولویت اول)
  passphrase?: string;
}

// ─── Cache ────────────────────────────────────────────────────────────────────

const CONFIG_CACHE_TTL_MS = 5 * 60 * 1000; // 5 دقیقه

interface CacheEntry {
  config: ServerConfig;
  expiresAt: number;
}

const configCache = new Map<string, CacheEntry>();

// ─── Functions ────────────────────────────────────────────────────────────────

/**
 * دریافت تنظیمات سرور از دیتابیس
 * برای محیط development از متغیرهای محیطی نیز می‌خواند
 */
export async function getServerConfig(serverId: string): Promise<ServerConfig> {
  // بررسی cache
  const cached = configCache.get(serverId);
  if (cached && Date.now() < cached.expiresAt) {
    return cached.config;
  }

  let config: ServerConfig;

  if (serverId === 'dev-server') {
    config = loadDevServerConfig();
  } else {
    config = await loadFromDatabase(serverId);
  }

  // ذخیره در cache
  configCache.set(serverId, {
    config,
    expiresAt: Date.now() + CONFIG_CACHE_TTL_MS,
  });

  return config;
}

/**
 * پاکسازی cache (برای تست یا بعد از update)
 */
export function clearServerConfigCache(serverId?: string): void {
  if (serverId) {
    configCache.delete(serverId);
  } else {
    configCache.clear();
  }
}

// ─── Private Helpers ──────────────────────────────────────────────────────────

function loadDevServerConfig(): ServerConfig {
  const host =
    process.env.DEV_SSH_HOST ??
    process.env.SSH_HOST ??
    process.env.SERVER_HOST;
  const username =
    process.env.DEV_SSH_USER ??
    process.env.SSH_USER ??
    process.env.SERVER_USER;
  const port = parseInt(
    process.env.DEV_SSH_PORT ??
      process.env.SSH_PORT ??
      process.env.SERVER_PORT ??
      '22',
    10
  );
  const privateKeyContent = process.env.SSH_PRIVATE_KEY;

  if (!host || !username) {
    throw new Error(
      'Dev server config incomplete. Set one of DEV_SSH_HOST/SSH_HOST/SERVER_HOST and DEV_SSH_USER/SSH_USER/SERVER_USER in .env.development'
    );
  }

  return {
    id: 'dev-server',
    name: 'Main Server',
    host,
    port,
    username,
    privateKeyContent,
  };
}

async function loadFromDatabase(serverId: string): Promise<ServerConfig> {
  const server = await prisma.server.findUnique({
    where: { id: serverId },
    select: {
      id: true,
      name: true,
      host: true,
      port: true,
      username: true,
      privateKeyContent: true,
      passphrase: true,
    },
  });

  if (!server) {
    throw new Error(`Server not found: ${serverId}`);
  }

  return {
    id: server.id,
    name: server.name,
    host: server.host,
    port: server.port ?? 22,
    username: server.username,
    privateKeyContent: server.privateKeyContent ?? undefined,
    passphrase: server.passphrase ?? undefined,
  };
}
