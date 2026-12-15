import { Global, Inject, Injectable, Module, type OnApplicationShutdown } from '@nestjs/common';

import { createDatabaseClient, type DatabaseClient } from '@sci2code/database';

import { APP_CONFIG } from '../../config/config.module.js';

import type { AppConfig } from '../../config/env.schema.js';

export const DATABASE_CLIENT = Symbol('DATABASE_CLIENT');

@Injectable()
class DatabaseLifecycle implements OnApplicationShutdown {
  constructor(@Inject(DATABASE_CLIENT) private readonly database: DatabaseClient) {}

  async onApplicationShutdown(): Promise<void> {
    await this.database.disconnect();
  }
}

/** Shared by the API and the worker. Requires ConfigModule. */
@Global()
@Module({
  providers: [
    {
      provide: DATABASE_CLIENT,
      inject: [APP_CONFIG],
      useFactory: (config: AppConfig) => createDatabaseClient(config.database),
    },
    DatabaseLifecycle,
  ],
  exports: [DATABASE_CLIENT],
})
export class DatabaseModule {}
