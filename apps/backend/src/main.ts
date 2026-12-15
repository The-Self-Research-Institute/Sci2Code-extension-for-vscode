import 'reflect-metadata';
import { Logger } from '@nestjs/common';

import { API_PREFIX, createApiApplication } from './api.application.js';
import { loadConfig } from './config/env.schema.js';

async function bootstrap(): Promise<void> {
  const config = loadConfig(process.env);
  const app = await createApiApplication(config);
  await app.listen(config.api.port, config.api.host);
  Logger.log(
    `API listening on http://${config.api.host}:${config.api.port}/${API_PREFIX}`,
    'Bootstrap',
  );
}

bootstrap().catch((error: unknown) => {
  Logger.error(error instanceof Error ? error.message : error, 'Bootstrap');
  process.exit(1);
});
