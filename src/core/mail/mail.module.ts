import { DynamicModule, Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { IMailService } from './mail.interface';
import { SmtpMailProvider } from './providers/smtp-mail.provider';

export const MAIL_SERVICE_TOKEN = 'MAIL_SERVICE_TOKEN';

@Global()
@Module({})
export class MailModule {
  static forRoot(): DynamicModule {
    const mailProvider = {
      provide: MAIL_SERVICE_TOKEN,
      useFactory: (configService: ConfigService): IMailService => {
        return new SmtpMailProvider(configService);
      },
      inject: [ConfigService],
    };

    return {
      module: MailModule,
      global: true,
      providers: [mailProvider, SmtpMailProvider],
      exports: [mailProvider],
    };
  }
}

export { IMailService };
