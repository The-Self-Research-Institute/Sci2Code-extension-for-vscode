import { createApiApplication } from '../../src/api.application';

import type { AppConfig } from '../../src/config/env.schema';
import type { INestApplication } from '@nestjs/common';

export interface RunningApi {
  readonly app: INestApplication;
  get(path: string): Promise<{ status: number; body: unknown }>;
  close(): Promise<void>;
}

/** Starts the real API application on an ephemeral port. */
export async function startApi(config: AppConfig): Promise<RunningApi> {
  const app = await createApiApplication(config);
  await app.listen(0, '127.0.0.1');
  const baseUrl = (await app.getUrl()).replace('[::1]', '127.0.0.1');
  return {
    app,
    get: async (path) => {
      const response = await fetch(`${baseUrl}${path}`);
      return { status: response.status, body: await response.json() };
    },
    close: () => app.close(),
  };
}
