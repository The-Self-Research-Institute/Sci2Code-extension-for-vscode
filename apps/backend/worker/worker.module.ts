import { Module, type DynamicModule } from '@nestjs/common';

import { ConfigModule } from '../src/config/config.module.js';
import { DatabaseModule } from '../src/infrastructure/database/database.module.js';

import { WorkerRuntime } from './worker.runtime.js';

import type { AppConfig } from '../src/config/env.schema.js';

/**
 * Root module of the background worker runtime. Shares configuration and infrastructure with the
 * API but registers no HTTP controllers.
 */
@Module({})
export class WorkerModule {
  static forRoot(config: AppConfig): DynamicModule {
    return {
      module: WorkerModule,
      imports: [ConfigModule.forRoot(config), DatabaseModule],
      providers: [WorkerRuntime],
    };
  }
}
