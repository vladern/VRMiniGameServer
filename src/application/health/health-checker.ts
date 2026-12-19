import type { Clock } from '../../domain/ports/clock.port.js';

export const SERVER_VERSION = '2.0.0';

export interface HealthStatus {
  status: string;
  version: string;
  uptimeSeconds: number;
  storageMode: string;
}

export class HealthChecker {
  private readonly startedAt: number;

  constructor(
    private readonly storageMode: string,
    private readonly clock: Clock
  ) {
    this.startedAt = clock.now().getTime();
  }

  run(): HealthStatus {
    return {
      status: 'ok',
      version: SERVER_VERSION,
      uptimeSeconds: Math.floor((this.clock.now().getTime() - this.startedAt) / 1000),
      storageMode: this.storageMode,
    };
  }
}
