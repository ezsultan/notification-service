import { Controller } from '@nestjs/common';
import { EventPattern, Payload } from '@nestjs/microservices';
import { plainToInstance } from 'class-transformer';
import { validateOrReject } from 'class-validator';
import { EmailService } from './email.service';
import { LoggerService } from '../../core/logger/logger.service';
import { SendEmailDto } from './dto/send-email.dto';
import { BulkEmailDto } from './dto/bulk-email.dto';
import { EMAIL_EVENTS } from '../../core/constants/events.constant';

@Controller()
export class EmailController {
  constructor(
    private readonly emailService: EmailService,
    private readonly logger: LoggerService,
  ) {}

  @EventPattern(EMAIL_EVENTS.SEND)
  async handleSendEmail(@Payload() payload: any): Promise<void> {
    this.logger.log(
      `Event received: ${EMAIL_EVENTS.SEND}`,
      'EmailController',
    );

    const dto = plainToInstance(SendEmailDto, payload);
    await validateOrReject(dto);
    await this.emailService.sendEmail(dto);
  }

  @EventPattern(EMAIL_EVENTS.BULK)
  async handleBulkEmail(@Payload() payload: any): Promise<void> {
    this.logger.log(
      `Event received: ${EMAIL_EVENTS.BULK}`,
      'EmailController',
    );

    const dto = plainToInstance(BulkEmailDto, payload);
    await validateOrReject(dto);
    await this.emailService.sendBulk(dto);
  }

  @EventPattern(EMAIL_EVENTS.TEMPLATE)
  async handleTemplateEmail(@Payload() payload: any): Promise<void> {
    this.logger.log(
      `Event received: ${EMAIL_EVENTS.TEMPLATE}`,
      'EmailController',
    );

    const dto = plainToInstance(SendEmailDto, payload);
    await validateOrReject(dto);
    await this.emailService.sendEmail(dto);
  }
}
