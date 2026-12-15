import {
  Injectable,
  Logger,
  type OnApplicationBootstrap,
  type OnApplicationShutdown,
} from '@nestjs/common';

const HEARTBEAT_INTERVAL_MS = 60_000;

/**
 * Owns the worker process lifetime. Job sources (queues, schedules) will be attached here by
 * future processors; until then it keeps the process alive and reports a periodic heartbeat.
 */
@Injectable()
export class WorkerRuntime implements OnApplicationBootstrap, OnApplicationShutdown {
  private readonly logger = new Logger(WorkerRuntime.name);
  private heartbeat: NodeJS.Timeout | undefined;

  onApplicationBootstrap(): void {
    this.heartbeat = setInterval(() => {
      this.logger.debug('Worker heartbeat');
    }, HEARTBEAT_INTERVAL_MS);
    this.logger.log('Worker started');
  }

  onApplicationShutdown(signal?: string): void {
    clearInterval(this.heartbeat);
    this.logger.log(`Worker stopped${signal ? ` (${signal})` : ''}`);
  }
}
