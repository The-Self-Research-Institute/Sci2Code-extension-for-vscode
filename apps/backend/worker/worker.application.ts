import { NestFactory } from '@nestjs/core';

import { enabledLogLevels, type AppConfig } from '../src/config/env.schema.js';

import { WorkerModule } from './worker.module.js';

import type { INestApplicationContext } from '@nestjs/common';

/** Builds the worker application context (no HTTP server). Shared by worker.main.ts and tests. */
export async function createWorkerApplication(config: AppConfig): Promise<INestApplicationContext> {
  const app = await NestFactory.createApplicationContext(WorkerModule.forRoot(config), {
    logger: enabledLogLevels(config.logLevel),
  });
  app.enableShutdownHooks();
  return app;
}
