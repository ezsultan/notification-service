/**
 * EmailPublisherService
 *
 * ═══════════════════════════════════════════════════════════════
 *  REFERENCE EXAMPLE
 * ═══════════════════════════════════════════════════════════════
 *
 *  This is a reference implementation showing how another NestJS
 *  application publishes email events to RabbitMQ.
 *
 *  To integrate this into YOUR application:
 *
 *  1. Copy the EMAIL_EVENTS constant into your constants file
 *  2. Inject your project's RabbitMQService (or equivalent)
 *  3. Publish events to the configured exchange
 *
 *  Usage example:
 *    const publisher = new EmailPublisherService(rabbitMQService, configService);
 *    await publisher.sendEmail({
 *      to: ['user@example.com'],
 *      subject: 'Welcome',
 *      template: 'welcome',
 *      context: { name: 'John' },
 *    });
 *
 * ═══════════════════════════════════════════════════════════════
 */

// Replace with your project's RabbitMQ service
// import { RabbitMQService } from 'src/core/rabbitmq/rabbitmq.service';
// import { ConfigService } from '@nestjs/config';

/**
 * Email event names — must match the Email Service consumers.
 * Copy this to your project's constants.
 */
export const EMAIL_EVENTS = {
  SEND: 'notification.email.send',
  BULK: 'notification.email.bulk',
  TEMPLATE: 'notification.email.template',
} as const;

export class EmailPublisherService {
  /**
   * @param rabbitMQService - Your project's RabbitMQ service
   * @param configService - Your project's ConfigService
   */
  constructor(
    private readonly rabbitMQService: any,
    private readonly configService: any,
  ) {}

  /**
   * Publish a single email event to the Email Service.
   */
  async sendEmail(payload: {
    to: string[];
    subject: string;
    template?: string;
    context?: Record<string, any>;
    html?: string;
    text?: string;
    cc?: string[];
    bcc?: string[];
    replyTo?: string;
    attachments?: Array<{
      filename: string;
      content?: Buffer | string;
      path?: string;
      contentType?: string;
    }>;
  }): Promise<void> {
    const exchange =
      this.configService.get?.('rabbitmq.exchange') || 'email.exchange';

    await this.rabbitMQService.publishEvent(
      exchange,
      EMAIL_EVENTS.SEND,
      payload,
    );
  }

  /**
   * Publish a templated email event to the Email Service.
   */
  async sendTemplateEmail(payload: {
    to: string[];
    subject: string;
    template: string;
    context: Record<string, any>;
    cc?: string[];
    bcc?: string[];
  }): Promise<void> {
    const exchange =
      this.configService.get?.('rabbitmq.exchange') || 'email.exchange';

    await this.rabbitMQService.publishEvent(
      exchange,
      EMAIL_EVENTS.TEMPLATE,
      payload,
    );
  }

  /**
   * Publish a bulk email event to the Email Service.
   */
  async sendBulkEmails(payload: {
    emails: Array<{
      to: string[];
      subject: string;
      template?: string;
      context?: Record<string, any>;
      html?: string;
      text?: string;
    }>;
  }): Promise<void> {
    const exchange =
      this.configService.get?.('rabbitmq.exchange') || 'email.exchange';

    await this.rabbitMQService.publishEvent(
      exchange,
      EMAIL_EVENTS.BULK,
      payload,
    );
  }
}
