import { NestFactory } from '@nestjs/core';

import { AppModule } from './app.module.js';
import { enabledLogLevels, type AppConfig } from './config/env.schema.js';

import type { INestApplication } from '@nestjs/common';

export const API_PREFIX = 'api';

/** Builds the HTTP API application. Shared by src/main.ts and the API tests. */
export async function createApiApplication(config: AppConfig): Promise<INestApplication> {
  const app = await NestFactory.create(AppModule.forRoot(config), {
    logger: enabledLogLevels(config.logLevel),
  });
  app.setGlobalPrefix(API_PREFIX);
  app.enableShutdownHooks();
  return app;
}
