import { afterEach, describe, expect, it } from 'vitest';

import { createDatabaseClient } from '@sci2code/database';

import { createTestDatabase, UNREACHABLE_DATABASE_URL } from '../fixtures/test-config';

describe('@sci2code/database (SQLite)', () => {
  const database = createTestDatabase();
  afterEach(() => {
    database.remove();
  });

  it('connects lazily and answers ping', async () => {
    const client = await createDatabaseClient({ provider: 'sqlite', url: database.url });
    await expect(client.ping()).resolves.toBeUndefined();
    await client.disconnect();
  });

  it('rejects ping when the database is unreachable', async () => {
    const client = await createDatabaseClient({
      provider: 'sqlite',
      url: UNREACHABLE_DATABASE_URL,
    });
    await expect(client.ping()).rejects.toThrow();
    await client.disconnect().catch(() => undefined);
  });
});
