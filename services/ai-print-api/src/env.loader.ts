import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { config } from 'dotenv';

const envPathCandidates = [
  resolve(process.cwd(), '.env'),
  resolve(process.cwd(), 'apps/api/.env'),
  resolve(__dirname, '..', '.env'),
  resolve(__dirname, '..', '..', '.env'),
  resolve(__dirname, '..', '..', '..', '.env'),
];

export function loadEnvironmentVariables(): void {
  const loadedPaths = new Set<string>();

  for (const envPath of envPathCandidates) {
    if (!existsSync(envPath) || loadedPaths.has(envPath)) {
      continue;
    }

    config({ path: envPath, override: false });
    loadedPaths.add(envPath);
  }
}
