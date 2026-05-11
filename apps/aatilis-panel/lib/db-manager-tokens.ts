import crypto from 'crypto';

export interface TokenData {
  dbName: string;
  dbUser: string;
  dbPassword: string;
  expiresAt: number;
}

// global برای جلوگیری از module isolation در Turbopack
const g = global as typeof global & { __dbManagerTokens?: Map<string, TokenData> };
if (!g.__dbManagerTokens) g.__dbManagerTokens = new Map();
const tokenStore = g.__dbManagerTokens;

function cleanExpired() {
  const now = Date.now();
  for (const [key, val] of tokenStore.entries()) {
    if (val.expiresAt < now) tokenStore.delete(key);
  }
}

export function createToken(data: Omit<TokenData, 'expiresAt'>): string {
  cleanExpired();
  const token = crypto.randomBytes(32).toString('hex');
  tokenStore.set(token, { ...data, expiresAt: Date.now() + 30 * 60 * 1000 });
  return token;
}

export function getTokenData(token: string): TokenData | null {
  cleanExpired();
  const data = tokenStore.get(token);
  if (!data || data.expiresAt < Date.now()) return null;
  return data;
}
