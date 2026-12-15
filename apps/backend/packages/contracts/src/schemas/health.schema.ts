import { z } from 'zod';

/** `GET /api/health` - liveness: the process is up and serving HTTP. */
export const HealthResponseSchema = z
  .object({
    status: z.literal('ok'),
    service: z.literal('api'),
    uptimeSeconds: z.number().int().nonnegative(),
    timestamp: z.iso.datetime(),
  })
  .strict();
export type HealthResponse = z.infer<typeof HealthResponseSchema>;

export const DependencyStatusSchema = z.enum(['up', 'down']);
export type DependencyStatus = z.infer<typeof DependencyStatusSchema>;

/** `GET /api/health/ready` - readiness: required dependencies are reachable (HTTP 200 or 503). */
export const ReadinessResponseSchema = z
  .object({
    status: z.enum(['ready', 'not_ready']),
    checks: z.object({ database: DependencyStatusSchema }).strict(),
  })
  .strict();
export type ReadinessResponse = z.infer<typeof ReadinessResponseSchema>;
