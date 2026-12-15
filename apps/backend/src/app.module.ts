import { Module, type DynamicModule } from '@nestjs/common';

import { ConfigModule } from './config/config.module.js';
import { DatabaseModule } from './infrastructure/database/database.module.js';
import { HealthModule } from './infrastructure/health/health.module.js';

import type { AppConfig } from './config/env.schema.js';

/** Root module of the HTTP API runtime. Business modules from src/modules are imported here. */
@Module({})
export class AppModule {
  static forRoot(config: AppConfig): DynamicModule {
    return {
      module: AppModule,
      imports: [ConfigModule.forRoot(config), DatabaseModule, HealthModule],
    };
  }
}
