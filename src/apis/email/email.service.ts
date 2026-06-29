import { Inject, Injectable } from '@nestjs/common';
import { MAIL_SERVICE_TOKEN, IMailService, SendMailOptions } from '../../core/mail';
import { TemplateService } from '../../providers/template/template.service';
import { LoggerService } from '../../core/logger/logger.service';
import { SendEmailDto } from './dto/send-email.dto';
import { BulkEmailDto } from './dto/bulk-email.dto';

@Injectable()
export class EmailService {
  constructor(
    @Inject(MAIL_SERVICE_TOKEN)
    private readonly mailService: IMailService,
    private readonly templateService: TemplateService,
    private readonly logger: LoggerService,
  ) {}

  async sendEmail(dto: SendEmailDto): Promise<void> {
    const startTime = Date.now();
    const recipients = Array.isArray(dto.to) ? dto.to.join(', ') : dto.to;

    this.logger.log(
      `Processing email send to: ${recipients} | subject: "${dto.subject}"`,
      'EmailService',
    );

    try {
      let html: string | undefined = dto.html;
      let text: string | undefined = dto.text;

      // Render template if template name is provided
      if (dto.template) {
        this.logger.log(
          `Rendering template "${dto.template}" for: ${recipients}`,
          'EmailService',
        );

        html = await this.templateService.render(dto.template, dto.context || {});

        this.logger.log(
          `Template "${dto.template}" rendered successfully for: ${recipients}`,
          'EmailService',
        );
      }

      const mailOptions: SendMailOptions = {
        to: dto.to,
        subject: dto.subject,
        html,
        text,
        cc: dto.cc,
        bcc: dto.bcc,
        replyTo: dto.replyTo,
        attachments: dto.attachments,
      };

      this.logger.log(
        `Sending email via SMTP to: ${recipients}`,
        'EmailService',
      );

      await this.mailService.send(mailOptions);

      const processingTime = Date.now() - startTime;
      this.logger.log(
        `Email sent successfully to: ${recipients} | processing time: ${processingTime}ms`,
        'EmailService',
      );
    } catch (error) {
      const processingTime = Date.now() - startTime;
      this.logger.error(
        `Failed to send email to: ${recipients} | processing time: ${processingTime}ms`,
        (error as Error).message,
        'EmailService',
      );
      throw error;
    }
  }

  async sendBulk(dto: BulkEmailDto): Promise<void> {
    this.logger.log(
      `Processing bulk email send for ${dto.emails.length} emails`,
      'EmailService',
    );

    for (const email of dto.emails) {
      await this.sendEmail(email);
    }

    this.logger.log(
      `Bulk email send completed for ${dto.emails.length} emails`,
      'EmailService',
    );
  }
}
