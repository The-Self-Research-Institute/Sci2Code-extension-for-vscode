import 'reflect-metadata';
import { Logger } from '@nestjs/common';

import { createWorkerApplication } from '../worker/worker.application.js';

import { loadConfig } from './config/env.schema.js';

async function bootstrap(): Promise<void> {
  const app = await createWorkerApplication(loadConfig(process.env));
  await app.init();
}

bootstrap().catch((error: unknown) => {
  Logger.error(error instanceof Error ? error.message : error, 'Worker');
  process.exit(1);
});
