import { afterEach, describe, expect, it } from 'vitest';

import type { DatabaseClient } from '@sci2code/database';

import { DATABASE_CLIENT } from '../../src/infrastructure/database/database.module';
import { createWorkerApplication } from '../../worker/worker.application';
import { WorkerRuntime } from '../../worker/worker.runtime';
import { createTestConfig, createTestDatabase } from '../fixtures/test-config';

describe('worker runtime', () => {
  const database = createTestDatabase();
  afterEach(() => {
    database.remove();
  });

  it('boots without an HTTP server and shares backend infrastructure', async () => {
    const app = await createWorkerApplication(createTestConfig(database.url));
    await app.init();
    try {
      expect(app.get(WorkerRuntime)).toBeInstanceOf(WorkerRuntime);
      await expect(app.get<DatabaseClient>(DATABASE_CLIENT).ping()).resolves.toBeUndefined();
      expect('getHttpServer' in app).toBe(false);
    } finally {
      await app.close();
    }
  });
});
