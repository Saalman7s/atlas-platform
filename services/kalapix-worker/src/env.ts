import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { config } from 'dotenv';

const envPathCandidates = [
  resolve(process.cwd(), '.env'),
  resolve(__dirname, '..', '.env'),
  resolve(__dirname, '..', '..', '.env'),
  resolve(__dirname, '..', '..', '..', '.env'),
];

let loaded = false;

export function loadEnvironmentVariables(): void {
  if (loaded) return;
  loaded = true;
  for (const envPath of envPathCandidates) {
    if (existsSync(envPath)) config({ path: envPath, override: false });
  }
}
