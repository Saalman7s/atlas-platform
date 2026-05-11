import { Client, SFTPWrapper, ConnectConfig } from 'ssh2';
import { EventEmitter } from 'events';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface SSHConnectionConfig {
  host: string;
  port: number;
  username: string;
  privateKey: string; // محتوای کلید، نه مسیر
  passphrase?: string;
  readyTimeout?: number;
  keepaliveInterval?: number;
}

export interface SSHCommandResult {
  stdout: string;
  stderr: string;
  exitCode: number;
}

interface PooledConnection {
  client: Client;
  config: SSHConnectionConfig;
  lastUsed: number;
  inUse: boolean;
  id: string;
}

// ─── Constants ────────────────────────────────────────────────────────────────

const POOL_MAX_SIZE = 5;
const POOL_IDLE_TIMEOUT_MS = 5 * 60 * 1000; // 5 دقیقه
const COMMAND_TIMEOUT_MS = 30 * 1000;        // 30 ثانیه
const MAX_RETRY_ATTEMPTS = 3;
const RETRY_DELAY_MS = 1000;
const READY_TIMEOUT_MS = 20 * 1000;

// ─── Connection Pool ──────────────────────────────────────────────────────────

class SSHConnectionPool extends EventEmitter {
  private pools = new Map<string, PooledConnection[]>();
  private cleanupTimer: ReturnType<typeof setInterval> | null = null;

  constructor() {
    super();
    this.startCleanupTimer();
  }

  private getPoolKey(config: SSHConnectionConfig): string {
    return `${config.username}@${config.host}:${config.port}`;
  }

  private startCleanupTimer(): void {
    this.cleanupTimer = setInterval(() => {
      this.cleanupIdleConnections();
    }, 60 * 1000); // هر دقیقه بررسی کن

    // از block شدن Node.js جلوگیری کن
    if (this.cleanupTimer.unref) {
      this.cleanupTimer.unref();
    }
  }

  private cleanupIdleConnections(): void {
    const now = Date.now();

    for (const [key, pool] of this.pools.entries()) {
      const activeConnections = pool.filter((conn) => {
        if (!conn.inUse && now - conn.lastUsed > POOL_IDLE_TIMEOUT_MS) {
          try {
            conn.client.end();
          } catch {
            // ignore
          }
          return false;
        }
        return true;
      });

      if (activeConnections.length === 0) {
        this.pools.delete(key);
      } else {
        this.pools.set(key, activeConnections);
      }
    }
  }

  async acquire(config: SSHConnectionConfig): Promise<PooledConnection> {
    const key = this.getPoolKey(config);
    const pool = this.pools.get(key) ?? [];

    // پیدا کردن کانکشن موجود و آزاد
    const available = pool.find((conn) => !conn.inUse);
    if (available) {
      available.inUse = true;
      available.lastUsed = Date.now();
      return available;
    }

    // بررسی ظرفیت Pool
    if (pool.length >= POOL_MAX_SIZE) {
      throw new Error(
        `SSH connection pool exhausted for ${key} (max: ${POOL_MAX_SIZE})`
      );
    }

    // ایجاد کانکشن جدید
    const connection = await this.createConnection(config);
    pool.push(connection);
    this.pools.set(key, pool);

    return connection;
  }

  release(connection: PooledConnection): void {
    connection.inUse = false;
    connection.lastUsed = Date.now();
  }

  private createConnection(
    config: SSHConnectionConfig
  ): Promise<PooledConnection> {
    return new Promise((resolve, reject) => {
      const client = new Client();
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

      const pooled: PooledConnection = {
        client,
        config,
        lastUsed: Date.now(),
        inUse: true,
        id,
      };

      const connectConfig: ConnectConfig = {
        host: config.host,
        port: config.port,
        username: config.username,
        privateKey: config.privateKey,
        passphrase: config.passphrase,
        readyTimeout: config.readyTimeout ?? READY_TIMEOUT_MS,
        keepaliveInterval: config.keepaliveInterval ?? 10000,
        algorithms: {
          kex: [
            'curve25519-sha256',
            'ecdh-sha2-nistp256',
            'diffie-hellman-group14-sha256',
          ],
          cipher: [
            'aes128-gcm@openssh.com',
            'aes256-gcm@openssh.com',
            'aes256-ctr',
          ],
          serverHostKey: [
            'ssh-ed25519',
            'ecdsa-sha2-nistp256',
            'rsa-sha2-256',
            'rsa-sha2-512',
          ],
        },
      };

      client
        .on('ready', () => resolve(pooled))
        .on('error', (err) => {
          reject(new Error(`SSH connection failed: ${err.message}`));
        })
        .on('end', () => {
          // کانکشن از Pool حذف می‌شود در cleanup
          const key = this.getPoolKey(config);
          const pool = this.pools.get(key) ?? [];
          this.pools.set(
            key,
            pool.filter((c) => c.id !== id)
          );
        })
        .connect(connectConfig);
    });
  }

  async destroy(): Promise<void> {
    if (this.cleanupTimer) {
      clearInterval(this.cleanupTimer);
    }

    for (const pool of this.pools.values()) {
      for (const conn of pool) {
        try {
          conn.client.end();
        } catch {
          // ignore
        }
      }
    }

    this.pools.clear();
  }
}

// Singleton Pool
const globalPool = new SSHConnectionPool();

// ─── Private Key Resolution ───────────────────────────────────────────────────

/**
 * محتوای کلید خصوصی را از متغیر محیطی می‌خواند.
 * برای محیط Docker از SSH_PRIVATE_KEY (محتوا) استفاده می‌شود.
 */
export function resolvePrivateKey(envKey?: string): string {
  // اولویت اول: محتوای مستقیم کلید از متغیر محیطی
  const keyContent = process.env.SSH_PRIVATE_KEY ?? envKey;

  if (keyContent) {
    // Normalize: جایگزینی \n literal با newline واقعی
    const normalized = keyContent.replace(/\\n/g, '\n').trim();

    if (
      normalized.includes('BEGIN') &&
      normalized.includes('PRIVATE KEY')
    ) {
      return normalized;
    }
  }

  throw new Error(
    'SSH private key not found. Set SSH_PRIVATE_KEY environment variable with key content.'
  );
}

// ─── Public API ───────────────────────────────────────────────────────────────

/**
 * اجرای دستور SSH با retry خودکار
 */
export async function executeSSHCommand(
  config: SSHConnectionConfig,
  command: string,
  options: { timeout?: number; retries?: number } = {}
): Promise<SSHCommandResult> {
  const timeout = options.timeout ?? COMMAND_TIMEOUT_MS;
  const maxRetries = options.retries ?? MAX_RETRY_ATTEMPTS;

  let lastError: Error | null = null;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    let connection: PooledConnection | null = null;

    try {
      connection = await globalPool.acquire(config);
      const result = await executeOnClient(connection.client, command, timeout);
      globalPool.release(connection);
      return result;
    } catch (err) {
      if (connection) {
        globalPool.release(connection);
      }

      lastError = err instanceof Error ? err : new Error(String(err));

      // اگر آخرین تلاش نیست، منتظر بمان
      if (attempt < maxRetries) {
        await delay(RETRY_DELAY_MS * attempt); // Exponential backoff
        continue;
      }
    }
  }

  throw new Error(
    `SSH command failed after ${maxRetries} attempts: ${lastError?.message}`
  );
}

/**
 * دریافت SFTP Session از یک کانکشن SSH
 */
export async function getSFTPSession(
  config: SSHConnectionConfig
): Promise<{ sftp: SFTPWrapper; release: () => void }> {
  const maxRetries = MAX_RETRY_ATTEMPTS;
  let lastError: Error | null = null;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    const connection = await globalPool.acquire(config);

    try {
      const sftp = await new Promise<SFTPWrapper>((resolve, reject) => {
        connection.client.sftp((err, session) => {
          if (err) {
            reject(new Error(`SFTP session failed: ${err.message}`));
            return;
          }

          resolve(session);
        });
      });

      return {
        sftp,
        release: () => globalPool.release(connection),
      };
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));

      try {
        connection.client.end();
      } catch {
        // ignore
      }

      if (attempt < maxRetries) {
        await delay(RETRY_DELAY_MS * attempt);
        continue;
      }
    }
  }

  throw new Error(
    `Failed to establish SFTP session after ${maxRetries} attempts: ${lastError?.message}`
  );
}

/**
 * پاکسازی تمام کانکشن‌ها (برای shutdown)
 */
export async function destroySSHPool(): Promise<void> {
  await globalPool.destroy();
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function executeOnClient(
  client: Client,
  command: string,
  timeout: number
): Promise<SSHCommandResult> {
  return new Promise((resolve, reject) => {
    let stdout = '';
    let stderr = '';
    let settled = false;

    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        reject(new Error(`SSH command timed out after ${timeout}ms: ${command}`));
      }
    }, timeout);

    client.exec(command, (err, stream) => {
      if (err) {
        clearTimeout(timer);
        reject(new Error(`SSH exec failed: ${err.message}`));
        return;
      }

      stream
        .on('close', (code: number) => {
          clearTimeout(timer);
          if (!settled) {
            settled = true;
            resolve({ stdout, stderr, exitCode: code ?? 0 });
          }
        })
        .on('data', (data: Buffer) => {
          stdout += data.toString('utf8');
        })
        .stderr.on('data', (data: Buffer) => {
          stderr += data.toString('utf8');
        });
    });
  });
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
