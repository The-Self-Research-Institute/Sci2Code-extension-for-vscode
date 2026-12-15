import { z } from 'zod';

const LOG_LEVELS = ['fatal', 'error', 'warn', 'log', 'debug', 'verbose'] as const;
export type LogLevel = (typeof LOG_LEVELS)[number];

export const EnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  LOG_LEVEL: z.enum(LOG_LEVELS).default('log'),
  API_HOST: z.string().min(1).default('0.0.0.0'),
  API_PORT: z.coerce.number().int().min(0).max(65_535).default(3000),
  DATABASE_PROVIDER: z.enum(['postgresql', 'sqlite']).default('postgresql'),
  DATABASE_URL: z.string().min(1),
});

export interface AppConfig {
  readonly env: 'development' | 'test' | 'production';
  readonly logLevel: LogLevel;
  readonly api: { readonly host: string; readonly port: number };
  readonly database: { readonly provider: 'postgresql' | 'sqlite'; readonly url: string };
}

/**
 * Parses and validates configuration from environment variables. Errors name the offending
 * variables but never echo their values, so secrets cannot leak into logs.
 */
export function loadConfig(env: Readonly<Record<string, string | undefined>>): AppConfig {
  const result = EnvSchema.safeParse(env);
  if (!result.success) {
    const problems = result.error.issues
      .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
      .join('; ');
    throw new Error(`Invalid environment configuration: ${problems}`);
  }
  const parsed = result.data;
  return {
    env: parsed.NODE_ENV,
    logLevel: parsed.LOG_LEVEL,
    api: { host: parsed.API_HOST, port: parsed.API_PORT },
    database: { provider: parsed.DATABASE_PROVIDER, url: parsed.DATABASE_URL },
  };
}

/** Nest logger levels enabled for a configured minimum level. */
export function enabledLogLevels(level: LogLevel): LogLevel[] {
  return LOG_LEVELS.slice(0, LOG_LEVELS.indexOf(level) + 1);
}
