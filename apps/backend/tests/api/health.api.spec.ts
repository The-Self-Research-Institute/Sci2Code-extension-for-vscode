import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { startApi, type RunningApi } from '../fixtures/api-client';
import {
  createTestConfig,
  createTestDatabase,
  UNREACHABLE_DATABASE_URL,
} from '../fixtures/test-config';

describe('health endpoints', () => {
  const database = createTestDatabase();
  let api: RunningApi;

  beforeAll(async () => {
    api = await startApi(createTestConfig(database.url));
  });
  afterAll(async () => {
    await api.close();
    database.remove();
  });

  it('GET /api/health reports liveness', async () => {
    const response = await api.get('/api/health');
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ status: 'ok', service: 'api' });
  });

  it('GET /api/health/ready reports a reachable database', async () => {
    const response = await api.get('/api/health/ready');
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ready', checks: { database: 'up' } });
  });

  it('unknown routes return 404', async () => {
    expect((await api.get('/api/does-not-exist')).status).toBe(404);
  });
});

describe('health endpoints without a database', () => {
  let api: RunningApi;

  beforeAll(async () => {
    api = await startApi(createTestConfig(UNREACHABLE_DATABASE_URL));
  });
  afterAll(async () => {
    await api.close();
  });

  it('stays live but reports not ready (503)', async () => {
    expect((await api.get('/api/health')).status).toBe(200);
    const response = await api.get('/api/health/ready');
    expect(response.status).toBe(503);
    expect(response.body).toEqual({ status: 'not_ready', checks: { database: 'down' } });
  });
});
