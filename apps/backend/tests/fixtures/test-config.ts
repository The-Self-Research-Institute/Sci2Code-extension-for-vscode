import { randomUUID } from 'node:crypto';
import { rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import type { AppConfig } from '../../src/config/env.schema';

export interface TestDatabase {
  readonly url: string;
  remove(): void;
}

/** A throwaway SQLite database file, so tests need no external services. */
export function createTestDatabase(): TestDatabase {
  const file = path.join(tmpdir(), `sci2code-test-${randomUUID()}.db`);
  return {
    url: `file:${file}`,
    remove: () => {
      rmSync(file, { force: true });
    },
  };
}

export function createTestConfig(databaseUrl: string): AppConfig {
  return {
    env: 'test',
    logLevel: 'error',
    api: { host: '127.0.0.1', port: 0 },
    database: { provider: 'sqlite', url: databaseUrl },
  };
}

/** A SQLite URL that can never be opened (its directory does not exist). */
export const UNREACHABLE_DATABASE_URL = `file:${path.join(tmpdir(), randomUUID(), 'missing', 'x.db')}`;
