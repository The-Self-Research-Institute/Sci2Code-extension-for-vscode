import { Controller, Get, Inject, ServiceUnavailableException } from '@nestjs/common';

import type { HealthResponse, ReadinessResponse } from '@sci2code/contracts';
import type { DatabaseClient } from '@sci2code/database';

import { DATABASE_CLIENT } from '../database/database.module.js';

@Controller('health')
export class HealthController {
  constructor(@Inject(DATABASE_CLIENT) private readonly database: DatabaseClient) {}

  /** Liveness: no dependency checks, so a slow database never restarts healthy processes. */
  @Get()
  liveness(): HealthResponse {
    return {
      status: 'ok',
      service: 'api',
      uptimeSeconds: Math.floor(process.uptime()),
      timestamp: new Date().toISOString(),
    };
  }

  /** Readiness: 200 when required dependencies are reachable, otherwise 503. */
  @Get('ready')
  async readiness(): Promise<ReadinessResponse> {
    try {
      await this.database.ping();
    } catch {
      const body: ReadinessResponse = { status: 'not_ready', checks: { database: 'down' } };
      throw new ServiceUnavailableException(body);
    }
    return { status: 'ready', checks: { database: 'up' } };
  }
}
