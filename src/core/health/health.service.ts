import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { RabbitMQService } from '../rabbitmq/rabbitmq.service';
import { LoggerService } from '../logger/logger.service';

export interface HealthCheckResult {
  status: 'ok' | 'error';
  details: Record<string, { status: string; message?: string }>;
  timestamp: string;
}

@Injectable()
export class HealthService {
  constructor(
    private readonly configService: ConfigService,
    private readonly rabbitMQService: RabbitMQService,
    private readonly logger: LoggerService,
  ) {}

  async check(): Promise<HealthCheckResult> {
    const checks: Record<string, { status: string; message?: string }> = {};

    // Application health is always checked
    checks['application'] = { status: 'ok' };

    // RabbitMQ check
    const rabbitmqUrl = this.configService.get<string>('rabbitmq.url');
    if (rabbitmqUrl) {
      try {
        const isConnected = this.rabbitMQService.isConnectedStatus();
        checks['rabbitmq'] = {
          status: isConnected ? 'ok' : 'error',
          message: isConnected ? undefined : 'Not connected',
        };
      } catch (error) {
        checks['rabbitmq'] = {
          status: 'error',
          message: (error as Error).message,
        };
      }
    }

    // SMTP check - verify configuration exists
    const smtpHost = this.configService.get<string>('mail.host');
    if (smtpHost) {
      checks['smtp'] = { status: 'ok' };
    }

    const allOk = Object.values(checks).every((c) => c.status === 'ok');

    this.logger.log(
      `Health check completed: ${allOk ? 'OK' : 'ERROR'}`,
      'HealthService',
    );

    return {
      status: allOk ? 'ok' : 'error',
      details: checks,
      timestamp: new Date().toISOString(),
    };
  }
}
