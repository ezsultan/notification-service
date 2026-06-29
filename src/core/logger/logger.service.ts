import { Injectable, Logger, Optional, Scope } from '@nestjs/common';
import { CorrelationId } from '../correlation/correlation-id';

export interface ILoggerService {
  log(message: string, context?: string): void;
  error(message: string, trace?: string, context?: string): void;
  warn(message: string, context?: string): void;
  debug(message: string, context?: string): void;
  verbose(message: string, context?: string): void;
}

@Injectable({ scope: Scope.TRANSIENT })
export class LoggerService implements ILoggerService {
  private readonly logger: Logger;

  constructor(@Optional() context?: string) {
    this.logger = new Logger(context);
  }

  private formatMessage(message: string): string {
    const correlationId = CorrelationId.get();
    if (correlationId) {
      return `[${correlationId}] ${message}`;
    }
    return message;
  }

  log(message: string, context?: string): void {
    if (context) {
      this.logger.log(this.formatMessage(message), context);
    } else {
      this.logger.log(this.formatMessage(message));
    }
  }

  error(message: string, trace?: string, context?: string): void {
    if (context) {
      this.logger.error(this.formatMessage(message), trace, context);
    } else {
      this.logger.error(this.formatMessage(message), trace);
    }
  }

  warn(message: string, context?: string): void {
    if (context) {
      this.logger.warn(this.formatMessage(message), context);
    } else {
      this.logger.warn(this.formatMessage(message));
    }
  }

  debug(message: string, context?: string): void {
    if (context) {
      this.logger.debug(this.formatMessage(message), context);
    } else {
      this.logger.debug(this.formatMessage(message));
    }
  }

  verbose(message: string, context?: string): void {
    if (context) {
      this.logger.verbose(this.formatMessage(message), context);
    } else {
      this.logger.verbose(this.formatMessage(message));
    }
  }
}
