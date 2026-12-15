import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { HealthResponseSchema, ReadinessResponseSchema } from '@sci2code/contracts';

import { startApi, type RunningApi } from '../fixtures/api-client';
import { createTestConfig, createTestDatabase } from '../fixtures/test-config';

/** The live API must produce exactly the shapes published in @sci2code/contracts. */
describe('API responses conform to @sci2code/contracts', () => {
  const database = createTestDatabase();
  let api: RunningApi;

  beforeAll(async () => {
    api = await startApi(createTestConfig(database.url));
  });
  afterAll(async () => {
    await api.close();
    database.remove();
  });

  it('GET /api/health matches HealthResponseSchema', async () => {
    const { body } = await api.get('/api/health');
    expect(HealthResponseSchema.safeParse(body).success).toBe(true);
  });

  it('GET /api/health/ready matches ReadinessResponseSchema', async () => {
    const { body } = await api.get('/api/health/ready');
    expect(ReadinessResponseSchema.safeParse(body).success).toBe(true);
  });
});
