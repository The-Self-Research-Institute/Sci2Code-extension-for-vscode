import { Global, Module, type DynamicModule } from '@nestjs/common';

import type { AppConfig } from './env.schema.js';

export const APP_CONFIG = Symbol('APP_CONFIG');

/** Provides the validated AppConfig to every module of the API and the worker. */
@Global()
@Module({})
export class ConfigModule {
  static forRoot(config: AppConfig): DynamicModule {
    return {
      module: ConfigModule,
      providers: [{ provide: APP_CONFIG, useValue: config }],
      exports: [APP_CONFIG],
    };
  }
}
